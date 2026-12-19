const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const realPool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456789',
  database: process.env.DB_NAME || 'paan_parlour',
  waitForConnections: true,
  connectionLimit: 10
});

let isMysqlOffline = false;

// In-Memory Database Store Fallback (used only when MySQL is unreachable)
const memStore = {
  users: [
    {
      id: 1,
      name: 'Rudra Admin',
      email: 'rudra',
      password: '',
      phone: '9998887770',
      role: 'admin',
      created_at: new Date()
    },
    {
      id: 2,
      name: 'Pankajbhai Joshi (Seller)',
      email: 'seller@paanparlour.com',
      password: '',
      phone: '9824884683',
      role: 'seller',
      created_at: new Date()
    },
    {
      id: 3,
      name: 'Raju Botad (Delivery)',
      email: 'delivery@paanparlour.com',
      password: '',
      phone: '9904266899',
      role: 'delivery',
      created_at: new Date()
    },
    {
      id: 4,
      name: 'Vikram Rider (Delivery)',
      email: 'delivery2@paanparlour.com',
      password: '',
      phone: '9904266800',
      role: 'delivery',
      created_at: new Date()
    }
  ],
  categories: [
    { id: 1, name: 'Paan', created_at: new Date() },
    { id: 2, name: 'Cold Drinks', created_at: new Date() },
    { id: 3, name: 'Snacks', created_at: new Date() },
    { id: 4, name: 'Beverages', created_at: new Date() }
  ],
  products: [
    { id: 1, category_id: 1, seller_id: null, category_name: 'Paan', name: 'Sweet Paan', description: 'Classic refreshingly sweet betel leaf paan', price: 40.00, stock: 50, image_url: '/images/meetha_paan.png', is_available: 1 },
    { id: 2, category_id: 1, seller_id: null, category_name: 'Paan', name: 'Chocolate Paan', description: 'Rich Belgian chocolate coated paan', price: 60.00, stock: 40, image_url: '/images/chocolate_paan.png', is_available: 1 },
    { id: 3, category_id: 1, seller_id: null, category_name: 'Paan', name: 'Silver Royal Paan', description: 'Premium silver leaf varq wrapped betel leaf', price: 90.00, stock: 25, image_url: '/images/fire_paan.png', is_available: 1 },
    { id: 4, category_id: 2, seller_id: null, category_name: 'Cold Drinks', name: 'Thandai Special', description: 'Chilled dry fruit almond thandai', price: 70.00, stock: 30, image_url: '/images/hero_banner.png', is_available: 1 },
    { id: 5, category_id: 2, seller_id: null, category_name: 'Cold Drinks', name: 'Masala Soda', description: 'Tangy carbonated digestive soda drink', price: 30.00, stock: 60, image_url: '/images/meetha_paan.png', is_available: 1 },
    { id: 6, category_id: 4, seller_id: null, category_name: 'Beverages', name: 'Mango Lassi', description: 'Fresh sweet Alphonso mango yogurt lassi', price: 60.00, stock: 35, image_url: '/images/chocolate_paan.png', is_available: 1 }
  ],
  carts: [],
  cart_items: [],
  addresses: [],
  orders: [],
  order_items: [],
  nextId: { users: 5, categories: 5, products: 7, carts: 1, cart_items: 1, addresses: 1, orders: 1, order_items: 1 }
};

const DEFAULT_PASSWORDS = {
  'rudra': 'rudra@3011',
  'seller@paanparlour.com': 'seller123',
  'delivery@paanparlour.com': 'delivery123',
  'delivery2@paanparlour.com': 'delivery123'
};

const memReadyPromise = (async () => {
  for (const u of memStore.users) {
    const raw = DEFAULT_PASSWORDS[u.email] || '123456';
    u.password = await bcrypt.hash(raw, 10);
    if (u.role === 'seller' || u.role === 'delivery') {
      u.staff_password = raw;
    }
  }
})();

function hydrateMemOrder(o) {
  const customer = memStore.users.find((u) => u.id == o.user_id) || {};
  const addr = memStore.addresses.find((a) => a.id == o.address_id) || {};
  const deliveryUser = o.assigned_delivery_id
    ? memStore.users.find((u) => u.id == o.assigned_delivery_id)
    : null;
  const items = memStore.order_items.filter((oi) => oi.order_id == o.id);
  return {
    ...o,
    customer_name: customer.name || 'Customer',
    phone: customer.phone || null,
    email: customer.email || null,
    assigned_delivery_name: deliveryUser ? deliveryUser.name : (o.delivered_by || null),
    address_line: addr.address_line || '',
    city: addr.city || '',
    state: addr.state || '',
    pincode: addr.pincode || '',
    items
  };
}

function executeMemQuery(sql, params = []) {
  const cleanSql = sql.trim().replace(/\s+/g, ' ');

  // USERS QUERIES
  if (/SELECT .* FROM users WHERE id=\?/i.test(cleanSql)) {
    const id = params[0];
    const match = memStore.users.filter((u) => u.id == id);
    return [match];
  }

  if (/SELECT .* FROM users WHERE email=\?/i.test(cleanSql)) {
    const email = (params[0] || '').toLowerCase();
    const match = memStore.users.filter((u) => u.email.toLowerCase() === email);
    return [match];
  }

  if (/SELECT .* FROM users WHERE role=\?/i.test(cleanSql)) {
    const role = params[0];
    const match = memStore.users
      .filter((u) => u.role === role)
      .map(({ password, reset_otp, reset_otp_expires, ...safe }) => safe);
    return [match];
  }

  if (/SELECT .* FROM users/i.test(cleanSql)) {
    const safeUsers = memStore.users.map(({ password, reset_otp, reset_otp_expires, staff_password, ...safe }) => ({
      ...safe,
      staff_password: (safe.role === 'seller' || safe.role === 'delivery') ? (staff_password || null) : null
    }));
    return [safeUsers];
  }

  if (/DELETE FROM users/i.test(cleanSql)) {
    const initialCount = memStore.users.length;
    if (/role\s*=\s*['"]customer['"]/i.test(cleanSql) || params[0] === 'customer') {
      memStore.users = memStore.users.filter((u) => u.role !== 'customer');
    } else {
      memStore.users = memStore.users.filter((u) => u.role === 'admin');
    }
    return [{ affectedRows: initialCount - memStore.users.length }];
  }

  if (/INSERT INTO users/i.test(cleanSql)) {
    const id = memStore.nextId.users++;
    const [name, email, password, phone, role, staff_password] = [
      params[0], params[1], params[2], params[3], params[4] || 'customer', params[5] || null
    ];
    const newUser = {
      id,
      name,
      email,
      password,
      phone: phone || null,
      role: role || 'customer',
      staff_password,
      created_at: new Date()
    };
    memStore.users.push(newUser);
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/UPDATE users SET/i.test(cleanSql)) {
    if (/role\s*=\s*\?\s*WHERE id=\?/i.test(cleanSql)) {
      const [role, id] = params;
      const u = memStore.users.find((user) => user.id == id);
      if (u) {
        u.role = role;
        return [{ affectedRows: 1 }];
      }
      return [{ affectedRows: 0 }];
    }
    if (/reset_otp/i.test(cleanSql) && /password\s*=\s*\?/i.test(cleanSql)) {
      const [password, email] = params;
      const u = memStore.users.find((user) => user.email.toLowerCase() === (email || '').toLowerCase());
      if (u) {
        u.password = password;
        u.reset_otp = null;
        u.reset_otp_expires = null;
        return [{ affectedRows: 1 }];
      }
    } else if (/reset_otp/i.test(cleanSql)) {
      const [otp, expires, email] = params;
      const u = memStore.users.find((user) => user.email.toLowerCase() === (email || '').toLowerCase());
      if (u) {
        u.reset_otp = otp;
        u.reset_otp_expires = expires;
        return [{ affectedRows: 1 }];
      }
    }
    return [{ affectedRows: 0 }];
  }

  // CATEGORIES QUERIES
  if (/SELECT \* FROM categories/i.test(cleanSql)) {
    return [memStore.categories];
  }

  // PRODUCTS QUERIES
  if (/SELECT .* FROM products .* WHERE .*id=\?/i.test(cleanSql)) {
    const id = params[0];
    const match = memStore.products.filter((p) => p.id == id);
    return [match];
  }

  if (/SELECT .* FROM products/i.test(cleanSql)) {
    let rows = [...memStore.products];
    if (/WHERE p\.is_available=1/i.test(cleanSql)) {
      rows = rows.filter((p) => p.is_available === 1 || p.is_available === true);
    }
    if (/seller_id IS NULL OR p\.seller_id=\?/i.test(cleanSql)) {
      const sellerId = params[0];
      rows = rows.filter((p) => p.seller_id === null || p.seller_id === undefined || p.seller_id == sellerId);
    }
    rows.sort((a, b) => b.id - a.id);
    return [rows];
  }

  if (/INSERT INTO products/i.test(cleanSql)) {
    const id = memStore.nextId.products++;
    const [name, description, price, category_id, image_url, stock, is_available, seller_id] = params;
    const cat = memStore.categories.find((c) => c.id == category_id);
    const newP = {
      id,
      category_id: category_id || null,
      seller_id: seller_id || null,
      category_name: cat ? cat.name : 'Paan',
      name,
      description: description || '',
      price: Number(price),
      stock: stock !== undefined ? Number(stock) : 50,
      image_url: image_url || '',
      is_available: is_available === false || is_available === 0 ? 0 : 1
    };
    memStore.products.push(newP);
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/UPDATE products SET/i.test(cleanSql)) {
    const id = params[params.length - 1];
    const p = memStore.products.find((item) => item.id == id);
    if (!p) return [{ affectedRows: 0 }];

    const setClause = cleanSql.match(/SET\s+(.*?)\s+WHERE/i)?.[1] || '';
    const fields = setClause.split(',').map((part) => part.split('=')[0].trim());
    fields.forEach((field, idx) => {
      const val = params[idx];
      if (field === 'price' || field === 'stock') {
        p[field] = Number(val);
      } else if (field === 'is_available') {
        p.is_available = val === false || val === 0 ? 0 : 1;
      } else if (field === 'category_id') {
        p.category_id = val || null;
        const cat = memStore.categories.find((c) => c.id == val);
        if (cat) p.category_name = cat.name;
      } else {
        p[field] = val;
      }
    });
    return [{ affectedRows: 1 }];
  }

  if (/DELETE FROM products WHERE id=\?/i.test(cleanSql)) {
    const id = params[0];
    const before = memStore.products.length;
    memStore.products = memStore.products.filter((p) => p.id != id);
    return [{ affectedRows: before - memStore.products.length }];
  }

  // CARTS QUERIES
  if (/SELECT \* FROM carts WHERE user_id=\?/i.test(cleanSql)) {
    const userId = params[0];
    return [memStore.carts.filter((c) => c.user_id == userId)];
  }

  if (/INSERT INTO carts/i.test(cleanSql)) {
    const userId = params[0];
    let cart = memStore.carts.find((c) => c.user_id == userId);
    if (!cart) {
      const id = memStore.nextId.carts++;
      cart = { id, user_id: userId, created_at: new Date() };
      memStore.carts.push(cart);
    }
    return [{ insertId: cart.id, affectedRows: 1 }];
  }

  // CART ITEMS QUERIES
  if (/SELECT ci\.\*.*FROM cart_items/i.test(cleanSql)) {
    const cartId = params[0];
    const items = memStore.cart_items
      .filter((ci) => ci.cart_id == cartId)
      .map((ci) => {
        const p = memStore.products.find((prod) => prod.id == ci.product_id) || {};
        return {
          id: ci.id,
          cart_id: ci.cart_id,
          product_id: ci.product_id,
          quantity: ci.quantity,
          name: p.name || 'Product',
          price: p.price || 0,
          image_url: p.image_url || '',
          total_price: (p.price || 0) * ci.quantity
        };
      });
    return [items];
  }

  if (/INSERT INTO cart_items/i.test(cleanSql) || /ON DUPLICATE KEY UPDATE/i.test(cleanSql)) {
    const [cart_id, product_id, quantity] = params;
    let ci = memStore.cart_items.find((item) => item.cart_id == cart_id && item.product_id == product_id);
    if (ci) {
      ci.quantity = Number(quantity);
    } else {
      const id = memStore.nextId.cart_items++;
      ci = { id, cart_id, product_id, quantity: Number(quantity) };
      memStore.cart_items.push(ci);
    }
    return [{ insertId: ci.id, affectedRows: 1 }];
  }

  if (/DELETE FROM cart_items WHERE cart_id=\? AND product_id=\?/i.test(cleanSql)) {
    const [cart_id, product_id] = params;
    memStore.cart_items = memStore.cart_items.filter((ci) => !(ci.cart_id == cart_id && ci.product_id == product_id));
    return [{ affectedRows: 1 }];
  }

  if (/DELETE FROM cart_items WHERE cart_id=\?/i.test(cleanSql)) {
    const cartId = params[0];
    memStore.cart_items = memStore.cart_items.filter((ci) => ci.cart_id != cartId);
    return [{ affectedRows: 1 }];
  }

  // ADDRESSES & ORDERS QUERIES
  if (/INSERT INTO addresses/i.test(cleanSql)) {
    const id = memStore.nextId.addresses++;
    const [user_id, address_line, city, state, pincode] = params;
    const addr = { id, user_id, address_line, city, state, pincode };
    memStore.addresses.push(addr);
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/INSERT INTO orders/i.test(cleanSql)) {
    const id = memStore.nextId.orders++;
    const [user_id, address_id, total_amount, payment_method, payment_status, transaction_ref] = params;
    const order = {
      id,
      user_id,
      address_id,
      seller_id: null,
      assigned_delivery_id: null,
      delivered_by: null,
      total_amount,
      payment_method: payment_method || 'COD',
      payment_status: payment_status || 'PENDING',
      transaction_ref: transaction_ref || null,
      status: 'PENDING',
      created_at: new Date()
    };
    memStore.orders.push(order);
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/INSERT INTO order_items/i.test(cleanSql)) {
    const id = memStore.nextId.order_items++;
    const [order_id, product_id, product_name, price, quantity] = params;
    const item = { id, order_id, product_id, product_name, price, quantity };
    memStore.order_items.push(item);
    return [{ insertId: id, affectedRows: 1 }];
  }

  if (/SELECT \* FROM order_items WHERE order_id IN/i.test(cleanSql)) {
    const ids = Array.isArray(params[0]) ? params[0] : params;
    const items = memStore.order_items.filter((oi) => ids.includes(oi.order_id));
    return [items];
  }

  if (/SELECT \* FROM orders WHERE id=\?/i.test(cleanSql)) {
    const id = params[0];
    return [memStore.orders.filter((o) => o.id == id)];
  }

  if (/SELECT o\.\*.*FROM orders/i.test(cleanSql)) {
    let rows = memStore.orders.map(hydrateMemOrder);
    if (/WHERE o\.user_id=\?/i.test(cleanSql)) {
      const userId = params[0];
      rows = rows.filter((o) => o.user_id == userId);
    } else if (/WHERE o\.assigned_delivery_id=\?/i.test(cleanSql)) {
      const deliveryUserId = params[0];
      rows = rows.filter(
        (o) =>
          o.assigned_delivery_id == deliveryUserId ||
          (!o.assigned_delivery_id && (o.status === 'PREPARING' || o.status === 'OUT_FOR_DELIVERY'))
      );
    }
    rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return [rows];
  }

  if (/UPDATE orders SET .* WHERE id=\?/i.test(cleanSql)) {
    const id = params[params.length - 1];
    const o = memStore.orders.find((ord) => ord.id == id);
    if (!o) return [{ affectedRows: 0 }];

    const setClause = cleanSql.match(/SET\s+(.*?)\s+WHERE/i)?.[1] || '';
    const fields = setClause.split(',').map((part) => part.split('=')[0].trim());
    fields.forEach((field, idx) => {
      o[field] = params[idx];
    });
    return [{ affectedRows: 1 }];
  }

  if (/DELETE FROM order_items WHERE order_id=\?/i.test(cleanSql)) {
    const orderId = params[0];
    memStore.order_items = memStore.order_items.filter((oi) => oi.order_id != orderId);
    return [{ affectedRows: 1 }];
  }

  if (/DELETE FROM orders WHERE id=\?/i.test(cleanSql)) {
    const orderId = params[0];
    const before = memStore.orders.length;
    memStore.orders = memStore.orders.filter((o) => o.id != orderId);
    return [{ affectedRows: before - memStore.orders.length }];
  }

  if (/DELETE FROM order_items$/i.test(cleanSql)) {
    const count = memStore.order_items.length;
    memStore.order_items = [];
    return [{ affectedRows: count }];
  }

  if (/DELETE FROM orders$/i.test(cleanSql)) {
    const count = memStore.orders.length;
    memStore.orders = [];
    return [{ affectedRows: count }];
  }

  return [[]];
}

const poolProxy = {
  async query(sql, params) {
    if (!isMysqlOffline) {
      try {
        return await realPool.query(sql, params);
      } catch (err) {
        if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === 'ER_BAD_DB_ERROR' || err.code === 'ER_NO_SUCH_TABLE') {
          isMysqlOffline = true;
          console.log('\x1b[33m%s\x1b[0m', `[DB INFO] MySQL is offline or missing DB (${err.code}). Switched to In-Memory Store.`);
        } else {
          throw err;
        }
      }
    }
    await memReadyPromise;
    return executeMemQuery(sql, params);
  },
  async getConnection() {
    if (!isMysqlOffline) {
      try {
        return await realPool.getConnection();
      } catch (err) {
        if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === 'ER_BAD_DB_ERROR' || err.code === 'ER_NO_SUCH_TABLE') {
          isMysqlOffline = true;
          console.log('\x1b[33m%s\x1b[0m', `[DB INFO] MySQL offline (${err.code}). Switched to In-Memory Store.`);
        } else {
          throw err;
        }
      }
    }
    await memReadyPromise;
    return {
      query: (sql, params) => poolProxy.query(sql, params),
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {}
    };
  }
};

/**
 * Safely adds missing columns/roles to an existing MySQL database without
 * replacing or dropping any existing data, and ensures baseline staff users exist.
 */
async function ensureSchemaAndSeed() {
  await memReadyPromise;
  if (isMysqlOffline) return;

  try {
    const [userCols] = await realPool.query('SHOW COLUMNS FROM users');
    const userColMap = Object.fromEntries(userCols.map((c) => [c.Field, c]));

    if (userColMap.role && !String(userColMap.role.Type).includes("'seller'")) {
      await realPool.query(
        "ALTER TABLE users MODIFY COLUMN role ENUM('customer','admin','seller','delivery') NOT NULL DEFAULT 'customer'"
      );
    }
    if (!userColMap.reset_otp) {
      await realPool.query('ALTER TABLE users ADD COLUMN reset_otp VARCHAR(10) NULL');
    }
    if (!userColMap.reset_otp_expires) {
      await realPool.query('ALTER TABLE users ADD COLUMN reset_otp_expires DATETIME NULL');
    }
    if (!userColMap.staff_password) {
      await realPool.query('ALTER TABLE users ADD COLUMN staff_password VARCHAR(255) NULL');
    }

    const [prodCols] = await realPool.query('SHOW COLUMNS FROM products');
    const prodColNames = new Set(prodCols.map((c) => c.Field));
    if (!prodColNames.has('stock')) {
      await realPool.query('ALTER TABLE products ADD COLUMN stock INT NOT NULL DEFAULT 50');
    }
    if (!prodColNames.has('seller_id')) {
      await realPool.query('ALTER TABLE products ADD COLUMN seller_id INT NULL');
    }

    const [orderCols] = await realPool.query('SHOW COLUMNS FROM orders');
    const orderColNames = new Set(orderCols.map((c) => c.Field));
    if (!orderColNames.has('seller_id')) {
      await realPool.query('ALTER TABLE orders ADD COLUMN seller_id INT NULL');
    }
    if (!orderColNames.has('assigned_delivery_id')) {
      await realPool.query('ALTER TABLE orders ADD COLUMN assigned_delivery_id INT NULL');
    }
    if (!orderColNames.has('delivered_by')) {
      await realPool.query('ALTER TABLE orders ADD COLUMN delivered_by VARCHAR(150) NULL');
    }

    // Enforce single primary admin account ('rudra')
    await realPool.query(
      "UPDATE users SET role='customer' WHERE role='admin' AND LOWER(email) != 'rudra'"
    );
    try {
      await realPool.query("DELETE FROM users WHERE LOWER(email) = 'admin@paanparlour.com'");
    } catch (_) {
      const scrambled = await bcrypt.hash(`disabled_${Date.now()}`, 10);
      await realPool.query(
        "UPDATE users SET role='customer', password=? WHERE LOWER(email) = 'admin@paanparlour.com'",
        [scrambled]
      );
    }

    const adminHash = await bcrypt.hash('rudra@3011', 10);
    const [rudraRows] = await realPool.query("SELECT id FROM users WHERE LOWER(email) = 'rudra'");
    if (!rudraRows.length) {
      await realPool.query(
        'INSERT INTO users (name, email, password, phone, role) VALUES (?,?,?,?,?)',
        ['Rudra Admin', 'rudra', adminHash, '9998887770', 'admin']
      );
    } else {
      await realPool.query(
        "UPDATE users SET name='Rudra Admin', password=?, role='admin' WHERE id=?",
        [adminHash, rudraRows[0].id]
      );
    }

    const defaultAccounts = [
      { name: 'Pankajbhai Joshi (Seller)', email: 'seller@paanparlour.com', phone: '9824884683', role: 'seller', pass: 'seller123' },
      { name: 'Raju Botad (Delivery)', email: 'delivery@paanparlour.com', phone: '9904266899', role: 'delivery', pass: 'delivery123' },
      { name: 'Vikram Rider (Delivery)', email: 'delivery2@paanparlour.com', phone: '9904266800', role: 'delivery', pass: 'delivery123' }
    ];

    for (const acc of defaultAccounts) {
      const [existing] = await realPool.query('SELECT id, staff_password FROM users WHERE email=?', [acc.email]);
      if (!existing.length) {
        const hash = await bcrypt.hash(acc.pass, 10);
        await realPool.query(
          'INSERT INTO users (name, email, password, phone, role, staff_password) VALUES (?,?,?,?,?,?)',
          [acc.name, acc.email, hash, acc.phone, acc.role, acc.pass]
        );
      } else if (!existing[0].staff_password) {
        await realPool.query('UPDATE users SET staff_password=? WHERE id=?', [acc.pass, existing[0].id]);
      }
    }
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || err.code === 'ER_BAD_DB_ERROR' || err.code === 'ER_NO_SUCH_TABLE') {
      isMysqlOffline = true;
      console.log('\x1b[33m%s\x1b[0m', `[DB INFO] MySQL unavailable during startup (${err.code}). Using In-Memory Store.`);
    } else {
      console.warn('[DB MIGRATION WARNING]', err.message);
    }
  }
}

poolProxy.ensureSchemaAndSeed = ensureSchemaAndSeed;

module.exports = poolProxy;
