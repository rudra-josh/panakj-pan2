require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const pool = require('./config/db');

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || !allowedOrigins.length || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true
}));
app.use(express.json({ limit: '5mb' }));

const frontendDistPath = path.join(__dirname, '../frontend/dist');
const hasFrontendBuild = fs.existsSync(path.join(frontendDistPath, 'index.html'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', message: 'Paan Parlour API is healthy' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/firebase', require('./routes/firebaseRoutes'));

if (hasFrontendBuild) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.json({ message: 'Paan Parlour API is running' }));
}

const { syncAllDataToFirebase } = require('./utils/syncToFirebase');

const PORT = process.env.PORT || 5000;

pool.ensureSchemaAndSeed().catch((err) => {
  console.warn('[STARTUP DB INIT WARNING]', err.message);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Paan Parlour API running on http://0.0.0.0:${PORT}`);

  // Trigger initial Firebase data sync 2 seconds after server start
  setTimeout(() => {
    syncAllDataToFirebase().catch((err) => {
      console.error('Initial Firebase sync failed:', err.message);
    });
  }, 2000);
});
