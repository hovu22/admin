const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const auth = require('../middleware/auth');
const JWT_SECRET = process.env.JWT_SECRET || 'webadmin_super_secret_2024';

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email và mật khẩu không được để trống.' });

  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!admin) return res.status(401).json({ success: false, message: 'Email không tồn tại.' });

  const valid = bcrypt.compareSync(password, admin.password);
  if (!valid) return res.status(401).json({ success: false, message: 'Mật khẩu không đúng.' });

  const token = jwt.sign({ id: admin.id, email: admin.email, name: admin.name, role: admin.role }, JWT_SECRET, { expiresIn: '8h' });
  const { password: _, ...adminData } = admin;
  res.json({ success: true, token, admin: adminData });
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  const admin = db.prepare('SELECT id, name, email, avatar, role, created_at FROM admins WHERE id = ?').get(req.admin.id);
  if (!admin) return res.status(404).json({ success: false, message: 'Không tìm thấy admin.' });
  res.json({ success: true, admin });
});

// PUT /api/auth/profile
router.put('/profile', auth, (req, res) => {
  const { name, email, avatar, currentPassword, newPassword } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.id);
  if (!admin) return res.status(404).json({ success: false, message: 'Không tìm thấy admin.' });

  if (newPassword) {
    if (!bcrypt.compareSync(currentPassword, admin.password))
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng.' });
    const hash = bcrypt.hashSync(newPassword, 10);
    db.prepare('UPDATE admins SET name=?, email=?, avatar=?, password=? WHERE id=?').run(name, email, avatar || null, hash, admin.id);
  } else {
    db.prepare('UPDATE admins SET name=?, email=?, avatar=? WHERE id=?').run(name, email, avatar || null, admin.id);
  }
  res.json({ success: true, message: 'Cập nhật thành công.' });
});

module.exports = router;

