const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const paginate = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// GET /api/orders
router.get('/', auth, (req, res) => {
  const { page, limit, offset } = paginate(req);
  const search = req.query.search ? `%${req.query.search}%` : '%';
  const status = req.query.status || null;

  let where = 'WHERE (order_code LIKE ? OR user_name LIKE ? OR user_email LIKE ?)';
  const params = [search, search, search];
  if (status) { where += ' AND status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM orders ${where}`).get(...params).cnt;
  const rows = db.prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  res.json({ success: true, data: rows, total, page, limit, pages: Math.ceil(total / limit) });
});

// GET /api/orders/:id
router.get('/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  row.items = JSON.parse(row.items || '[]');
  res.json({ success: true, data: row });
});

// PATCH /api/orders/:id/status
router.patch('/:id/status', auth, (req, res) => {
  const { status, payment_status } = req.body;
  const allowed = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];
  if (status && !allowed.includes(status))
    return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ.' });

  const exists = db.prepare('SELECT id FROM orders WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });

  if (status) db.prepare('UPDATE orders SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status, req.params.id);
  if (payment_status) db.prepare('UPDATE orders SET payment_status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(payment_status, req.params.id);
  res.json({ success: true, message: 'Cập nhật đơn hàng thành công.' });
});

// DELETE /api/orders/:id
router.delete('/:id', auth, (req, res) => {
  const exists = db.prepare('SELECT id FROM orders WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Xóa đơn hàng thành công.' });
});

module.exports = router;
