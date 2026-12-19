const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const generateToken = require('../utils/token');

function formatError(err) {
  if (err.code === 'ECONNREFUSED') {
    return 'Database connection failed. Please make sure MySQL service is running on port 3306.';
  }
  if (err.code === 'ER_BAD_DB_ERROR') {
    return 'Database paan_parlour does not exist. Please import database/schema.sql.';
  }
  if (err.code === 'ER_NO_SUCH_TABLE') {
    return 'Database table does not exist. Please import database/schema.sql.';
  }
  return err.message || err.sqlMessage || err.code || 'Internal server error';
}

const { sendResetPasswordEmail, sendVerificationOtpEmail } = require('../utils/mailer');
const { syncUserToFirebase } = require('../utils/syncToFirebase');

// Store pending registration OTPs in-memory: Map<cleanEmail, { otp, expires }>
const registerOtps = new Map();

// Login attempt tracking: Map<cleanEmail, { count, lockedUntil }>
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const loginAttempts = new Map();

function formatRemainingLockTime(lockedUntil) {
  const remainingSec = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return { remainingSec, text: mins > 0 ? `${mins}m ${secs}s` : `${secs}s` };
}

function recordFailedLoginAttempt(key) {
  const current = loginAttempts.get(key) || { count: 0, lockedUntil: null };
  const nextCount = current.count + 1;
  if (nextCount >= MAX_LOGIN_ATTEMPTS) {
    const lockedUntil = Date.now() + LOCK_DURATION_MS;
    loginAttempts.set(key, { count: nextCount, lockedUntil });
    return { locked: true, lockedUntil, remainingAttempts: 0 };
  }
  loginAttempts.set(key, { count: nextCount, lockedUntil: null });
  return { locked: false, lockedUntil: null, remainingAttempts: MAX_LOGIN_ATTEMPTS - nextCount };
}

async function sendRegisterOtp(req, res) {
  try {
    const { email, name } = req.body;
    if (!email || !email.trim()) return res.status(400).json({ message: 'Email address is required' });

    const cleanEmail = email.trim().toLowerCase();

    // Check if email already registered
    const [existing] = await pool.query('SELECT id FROM users WHERE email=?', [cleanEmail]);
    if (existing.length) {
      return res.status(409).json({ message: 'Email is already registered. Please sign in.' });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    registerOtps.set(cleanEmail, { otp, expires });

    try {
      await sendVerificationOtpEmail(cleanEmail, otp, name || '');
      res.json({ message: 'Verification OTP sent to your email address.' });
    } catch (mailErr) {
      registerOtps.delete(cleanEmail);
      const reason = mailErr.code || mailErr.message || 'SMTP error';
      res.status(502).json({
        message: `Failed to send OTP email (${reason}). Please verify SMTP settings on the server and try again.`
      });
    }
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function register(req, res) {
  try {
    const { name, email, password, phone, otp, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });

    const cleanEmail = email.trim().toLowerCase();

    if (!otp || !otp.toString().trim()) {
      return res.status(400).json({ message: 'Email verification OTP code is required' });
    }

    const pending = registerOtps.get(cleanEmail);
    if (!pending || pending.otp.toString() !== otp.toString().trim()) {
      return res.status(400).json({ message: 'Invalid verification OTP. Please check your email and try again.' });
    }

    if (new Date() > pending.expires) {
      registerOtps.delete(cleanEmail);
      return res.status(400).json({ message: 'Verification OTP code has expired. Please request a new OTP.' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email=?', [cleanEmail]);
    if (existing.length) {
      registerOtps.delete(cleanEmail);
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Public self-registration is strictly restricted to customer accounts
    const userRole = 'customer';

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name,email,password,phone,role) VALUES (?,?,?,?,?)',
      [name, cleanEmail, hashed, phone || null, userRole]
    );

    // Clear consumed OTP
    registerOtps.delete(cleanEmail);

    const user = { id: result.insertId, name, email: cleanEmail, phone: phone || null, role: userRole };
    await syncUserToFirebase(cleanEmail);
    res.status(201).json({ user, token: generateToken(user) });
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}


async function login(req, res) {
  try {
    const { email, password, portal } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email/ID and password are required' });
    }
    const cleanEmail = email.trim().toLowerCase();

    const attemptRecord = loginAttempts.get(cleanEmail);
    if (attemptRecord && attemptRecord.lockedUntil) {
      if (Date.now() < attemptRecord.lockedUntil) {
        const { remainingSec, text } = formatRemainingLockTime(attemptRecord.lockedUntil);
        return res.status(429).json({
          message: `Too many failed login attempts. Account is locked for 10 minutes. Try again in ${text}.`,
          lockedUntil: attemptRecord.lockedUntil,
          remainingSeconds: remainingSec
        });
      }
      loginAttempts.delete(cleanEmail);
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email=?', [cleanEmail]);
    if (!rows.length) {
      const result = recordFailedLoginAttempt(cleanEmail);
      if (result.locked) {
        return res.status(429).json({
          message: 'Too many failed login attempts (5/5). Login is locked for 10 minutes.',
          lockedUntil: result.lockedUntil,
          remainingSeconds: Math.ceil(LOCK_DURATION_MS / 1000)
        });
      }
      return res.status(401).json({
        message: `Invalid email/ID or password. ${result.remainingAttempts} attempt(s) remaining before 10-minute lock.`,
        remainingAttempts: result.remainingAttempts
      });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      const result = recordFailedLoginAttempt(cleanEmail);
      if (result.locked) {
        return res.status(429).json({
          message: 'Too many failed login attempts (5/5). Login is locked for 10 minutes.',
          lockedUntil: result.lockedUntil,
          remainingSeconds: Math.ceil(LOCK_DURATION_MS / 1000)
        });
      }
      return res.status(401).json({
        message: `Invalid email/ID or password. ${result.remainingAttempts} attempt(s) remaining before 10-minute lock.`,
        remainingAttempts: result.remainingAttempts
      });
    }

    if (user.role === 'admin' && user.email.toLowerCase() !== 'rudra') {
      return res.status(403).json({
        message: 'Access denied. Only the primary admin account is permitted.'
      });
    }

    const portalRoleMap = {
      admin: ['admin'],
      seller: ['seller', 'admin'],
      delivery: ['delivery', 'admin']
    };
    if (portal && portalRoleMap[portal]) {
      if (!portalRoleMap[portal].includes(user.role)) {
        return res.status(403).json({
          message: `Access denied. Your account (${user.role}) does not have ${portal} portal permissions.`
        });
      }
    }

    loginAttempts.delete(cleanEmail);

    const safeUser = { id: user.id, name: user.name, email: user.email, phone: user.phone || null, role: user.role };
    res.json({ user: safeUser, token: generateToken(safeUser) });
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function me(req, res) {
  res.json({ user: req.user });
}

async function listUsers(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, phone, role, CASE WHEN role IN ('seller', 'delivery') THEN staff_password ELSE NULL END AS staff_password, created_at FROM users ORDER BY id DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function createStaffUser(req, res) {
  try {
    const { name, email, password, phone, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const allowedRoles = ['seller', 'delivery', 'customer'];
    const targetRole = (role || 'seller').toLowerCase();
    if (targetRole === 'admin') {
      return res.status(403).json({ message: 'Only the single primary admin account (rudra) is allowed.' });
    }
    if (!allowedRoles.includes(targetRole)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email=?', [cleanEmail]);
    if (existing.length) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const staffPass = (targetRole === 'seller' || targetRole === 'delivery') ? password : null;
    const [result] = await pool.query(
      'INSERT INTO users (name,email,password,phone,role,staff_password) VALUES (?,?,?,?,?,?)',
      [name.trim(), cleanEmail, hashed, phone || null, targetRole, staffPass]
    );

    const user = { id: result.insertId, name: name.trim(), email: cleanEmail, phone: phone || null, role: targetRole };
    await syncUserToFirebase(cleanEmail);
    res.status(201).json({ user, message: `${targetRole} account created` });
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function updateUserRole(req, res) {
  try {
    const { role } = req.body;
    const allowedRoles = ['customer', 'seller', 'delivery'];
    if (role === 'admin') {
      return res.status(403).json({ message: 'Admin role cannot be assigned. Only rudra is admin.' });
    }
    if (!role || !allowedRoles.includes(role)) {
      return res.status(400).json({ message: 'Valid role required (customer, seller, delivery)' });
    }
    const [existingRows] = await pool.query('SELECT email FROM users WHERE id=?', [req.params.id]);
    if (!existingRows.length) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (existingRows[0].email.toLowerCase() === 'rudra') {
      return res.status(403).json({ message: 'Primary admin account role cannot be modified.' });
    }
    const [result] = await pool.query('UPDATE users SET role=? WHERE id=?', [role, req.params.id]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: `User #${req.params.id} role updated to ${role}` });
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) return res.status(400).json({ message: 'Email address is required' });

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === 'rudra') {
      return res.status(403).json({ message: 'Password reset is disabled for the primary admin account.' });
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE email=?', [cleanEmail]);
    
    if (!rows.length) {
      return res.status(404).json({ message: 'No account found with this email address.' });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query('UPDATE users SET reset_otp=?, reset_otp_expires=? WHERE email=?', [otp, expires, cleanEmail]);

    try {
      await sendResetPasswordEmail(cleanEmail, otp);
      res.json({ message: 'Password reset verification code (OTP) sent to your email address.' });
      syncUserToFirebase(cleanEmail).catch(() => {});
    } catch (mailErr) {
      await pool.query('UPDATE users SET reset_otp=NULL, reset_otp_expires=NULL WHERE email=?', [cleanEmail]);
      const reason = mailErr.code || mailErr.message || 'SMTP error';
      res.status(502).json({
        message: `Failed to send password reset email (${reason}). Please verify SMTP settings on the server and try again.`
      });
    }
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function resetPassword(req, res) {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'Email, OTP code and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [rows] = await pool.query('SELECT * FROM users WHERE email=?', [cleanEmail]);
    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = rows[0];
    if (!user.reset_otp || user.reset_otp.toString() !== otp.toString()) {
      return res.status(400).json({ message: 'Invalid OTP code. Please check your email and try again.' });
    }

    if (user.reset_otp_expires && new Date() > new Date(user.reset_otp_expires)) {
      return res.status(400).json({ message: 'OTP code has expired. Please request a new code.' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password=?, reset_otp=NULL, reset_otp_expires=NULL WHERE email=?', [hashed, cleanEmail]);

    // Update Firebase Firestore
    await syncUserToFirebase(cleanEmail);

    res.json({ message: 'Password updated successfully! You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

async function removeBuyers(req, res) {
  try {
    const [result] = await pool.query("DELETE FROM users WHERE role = 'customer'");
    res.json({
      message: 'All buyer/customer accounts removed successfully',
      deletedCount: result.affectedRows || 0
    });
  } catch (err) {
    res.status(500).json({ message: formatError(err) });
  }
}

module.exports = {
  register,
  sendRegisterOtp,
  login,
  me,
  listUsers,
  createStaffUser,
  updateUserRole,
  removeBuyers,
  forgotPassword,
  resetPassword
};





