const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const paginate = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// GET /api/users
router.get('/', auth, (req, res) => {
  const { page, limit, offset } = paginate(req);
  const search = req.query.search ? `%${req.query.search}%` : '%';
  const status = req.query.status || null;

  let where = 'WHERE (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
  const params = [search, search, search];
  if (status) { where += ' AND status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM users ${where}`).get(...params).cnt;
  const rows = db.prepare(`
    SELECT u.*, 
      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) as order_count,
      (SELECT COALESCE(SUM(o.total),0) FROM orders o WHERE o.user_id = u.id AND o.status = 'delivered') as total_spent
    FROM users u ${where}
    ORDER BY u.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, limit, offset);
  res.json({ success: true, data: rows, total, page, limit, pages: Math.ceil(total / limit) });
});

// GET /api/users/:id
router.get('/:id', auth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });
  const orders = db.prepare('SELECT id, order_code, total, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 10').all(req.params.id);
  res.json({ success: true, data: { ...user, orders } });
});

// POST /api/users
router.post('/', auth, (req, res) => {
  const { name, email, phone, address, status } = req.body;
  if (!name || !email) return res.status(400).json({ success: false, message: 'Tên và email không được để trống.' });
  try {
    const info = db.prepare('INSERT INTO users (name, email, phone, address, status) VALUES (?,?,?,?,?)').run(name, email, phone || '', address || '', status || 'active');
    res.json({ success: true, message: 'Thêm người dùng thành công.', id: info.lastInsertRowid });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Email đã tồn tại.' });
    throw e;
  }
});

// PUT /api/users/:id
router.put('/:id', auth, (req, res) => {
  const { name, email, phone, address, status } = req.body;
  const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });
  try {
    db.prepare('UPDATE users SET name=?,email=?,phone=?,address=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name, email, phone, address, status, req.params.id);
    res.json({ success: true, message: 'Cập nhật thành công.' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Email đã tồn tại.' });
    throw e;
  }
});

// PATCH /api/users/:id/status
router.patch('/:id/status', auth, (req, res) => {
  const { status } = req.body;
  const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });
  db.prepare('UPDATE users SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status, req.params.id);
  res.json({ success: true, message: 'Cập nhật trạng thái thành công.' });
});

// DELETE /api/users/:id
router.delete('/:id', auth, (req, res) => {
  const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Xóa người dùng thành công.' });
});

module.exports = router;
