const nodemailer = require('nodemailer');

function createSmtpTransporter(portOverride = null) {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '').trim();

  if (!user || !pass) {
    throw new Error('SMTP_USER or SMTP_PASS is not configured on the server.');
  }

  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const isGmail = host.toLowerCase().includes('gmail');
  const resolvedHost = isGmail ? 'smtp.gmail.com' : host;
  const port = portOverride || Number(process.env.SMTP_PORT) || (isGmail ? 465 : 587);
  const secure = portOverride ? (portOverride === 465) : (process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : (port === 465));

  return nodemailer.createTransport({
    host: resolvedHost,
    port,
    secure,
    family: 4, // Force IPv4 to avoid ESOCKET/ENETUNREACH on cloud containers like Render
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: { rejectUnauthorized: false }
  });
}

async function sendMailWithFallback(mailOptions) {
  // 1. Brevo HTTPS Email API (works on Render free tier over port 443, no custom domain needed)
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  if (brevoKey) {
    const senderEmail = (process.env.SMTP_USER || '').trim() || 'pankajpan9561@gmail.com';
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        sender: { name: 'Paan Parlour Support', email: senderEmail },
        to: [{ email: mailOptions.to }],
        subject: mailOptions.subject,
        htmlContent: mailOptions.html,
        textContent: mailOptions.text
      })
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Brevo API error (${res.status}): ${errBody}`);
    }
    return await res.json();
  }

  // 2. Resend HTTPS Email API (works on Render free tier over port 443)
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || 'Paan Parlour <onboarding@resend.dev>',
        to: [mailOptions.to],
        subject: mailOptions.subject,
        html: mailOptions.html,
        text: mailOptions.text
      })
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Resend API error (${res.status}): ${errBody}`);
    }
    return await res.json();
  }

  const primaryTransporter = createSmtpTransporter();
  try {
    return await primaryTransporter.sendMail(mailOptions);
  } catch (err) {
    const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim().toLowerCase();
    const isGmail = host.includes('gmail');
    if (isGmail && (err.code === 'ESOCKET' || err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED')) {
      const currentPort = Number(process.env.SMTP_PORT) || 465;
      const altPort = currentPort === 465 ? 587 : 465;
      const altTransporter = createSmtpTransporter(altPort);
      return await altTransporter.sendMail(mailOptions);
    }
    throw err;
  }
}

async function sendResetPasswordEmail(toEmail, otpCode) {
  const senderEmail = (process.env.SMTP_USER || '').trim() || 'support@paanparlour.com';

  const mailOptions = {
    from: `"Paan Parlour Support" <${senderEmail}>`,
    to: toEmail,
    subject: 'Paan Parlour - Password Reset Verification Code',
    text: `Your Paan Parlour password reset OTP is: ${otpCode}. It is valid for 15 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #fafafa;">
        <h2 style="color: #064e3b; text-align: center; margin-bottom: 20px;">Paan Parlour</h2>
        <h3 style="color: #333;">Password Reset Request</h3>
        <p style="color: #555; font-size: 15px;">We received a request to reset your password. Use the 6-digit OTP verification code below:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #059669; background: #e6f4ea; padding: 12px 24px; border-radius: 8px; display: inline-block;">${otpCode}</span>
        </div>
        <p style="color: #777; font-size: 13px;">This code is valid for 15 minutes. If you did not request a password reset, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e0e0e0; margin-top: 25px;">
        <p style="color: #aaa; font-size: 12px; text-align: center;">&copy; ${new Date().getFullYear()} Paan Parlour Home Delivery. All rights reserved.</p>
      </div>
    `
  };

  try {
    const info = await sendMailWithFallback(mailOptions);
    console.log('\x1b[32m%s\x1b[0m', `📧 [EMAIL SUCCESS] Reset OTP delivered to: ${toEmail}`);
    return info;
  } catch (smtpErr) {
    console.error('[EMAIL ERROR] Reset OTP SMTP delivery failed:', smtpErr.message);
    throw smtpErr;
  }
}

async function sendVerificationOtpEmail(toEmail, otpCode, name = '') {
  const senderEmail = (process.env.SMTP_USER || '').trim() || 'support@paanparlour.com';
  const greetingName = name ? ` ${name}` : '';

  const mailOptions = {
    from: `"Paan Parlour Support" <${senderEmail}>`,
    to: toEmail,
    subject: 'Paan Parlour - Registration Email Verification Code',
    text: `Hello${greetingName}, your Paan Parlour registration verification OTP code is: ${otpCode}. It is valid for 15 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #fafafa;">
        <h2 style="color: #064e3b; text-align: center; margin-bottom: 20px;">Paan Parlour</h2>
        <h3 style="color: #333;">Verify Your Email Address</h3>
        <p style="color: #555; font-size: 15px;">Hello${greetingName}, welcome to Paan Parlour! Use the 6-digit OTP verification code below to complete your registration:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #059669; background: #e6f4ea; padding: 12px 24px; border-radius: 8px; display: inline-block;">${otpCode}</span>
        </div>
        <p style="color: #777; font-size: 13px;">This code is valid for 15 minutes. If you did not attempt to register on Paan Parlour, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e0e0e0; margin-top: 25px;">
        <p style="color: #aaa; font-size: 12px; text-align: center;">&copy; ${new Date().getFullYear()} Paan Parlour Home Delivery. All rights reserved.</p>
      </div>
    `
  };

  try {
    const info = await sendMailWithFallback(mailOptions);
    console.log('\x1b[32m%s\x1b[0m', `📧 [EMAIL SUCCESS] Registration OTP delivered to: ${toEmail}`);
    return info;
  } catch (smtpErr) {
    console.error('[EMAIL ERROR] Registration OTP SMTP delivery failed:', smtpErr.message);
    throw smtpErr;
  }
}

module.exports = { sendResetPasswordEmail, sendVerificationOtpEmail };

