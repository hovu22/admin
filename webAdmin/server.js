const express = require('express');
const cors    = require('cors');
const path    = require('path');
const morgan  = require('morgan');
const mongo   = require('./mongo');

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(express.static(path.join(__dirname, 'public/dist')));
app.use(express.static(path.join(__dirname, 'public')));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products',   require('./routes/products'));
app.use('/api/orders',     require('./routes/orders'));
app.use('/api/users',      require('./routes/users'));
app.use('/api/coupons',    require('./routes/coupons'));
app.use('/api/reviews',    require('./routes/reviews'));
app.use('/api/stats',      require('./routes/stats'));
app.use('/api/settings',   require('./routes/settings'));

// ─── SPA Fallback ─────────────────────────────────────────────────────────────
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dist', 'index.html'));
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Lỗi máy chủ nội bộ.', error: err.message });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
mongo.connect()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 WebAdmin Server đang chạy tại: http://localhost:${PORT}`);
      console.log(`📧 Tài khoản: admin@webadmin.com`);
      console.log(`🔑 Mật khẩu: Admin@123\n`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB Atlas connection failed:', err.message || err);
    process.exit(1);
  });
