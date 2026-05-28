const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const paginate = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// GET /api/reviews
router.get('/', auth, (req, res) => {
  const { page, limit, offset } = paginate(req);
  const search = req.query.search ? `%${req.query.search}%` : '%';
  const status = req.query.status || null;
  const rating = req.query.rating ? parseInt(req.query.rating) : null;

  let where = 'WHERE (r.user_name LIKE ? OR r.comment LIKE ?)';
  const params = [search, search];
  if (status) { where += ' AND r.status = ?'; params.push(status); }
  if (rating) { where += ' AND r.rating = ?'; params.push(rating); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM reviews r ${where}`).get(...params).cnt;
  const rows = db.prepare(`
    SELECT r.*, p.name as product_name
    FROM reviews r
    LEFT JOIN products p ON r.product_id = p.id
    ${where}
    ORDER BY r.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, limit, offset);
  res.json({ success: true, data: rows, total, page, limit, pages: Math.ceil(total / limit) });
});

// GET /api/reviews/:id
router.get('/:id', auth, (req, res) => {
  const row = db.prepare(`
    SELECT r.*, p.name as product_name FROM reviews r
    LEFT JOIN products p ON r.product_id = p.id WHERE r.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
  res.json({ success: true, data: row });
});

// PATCH /api/reviews/:id/status
router.patch('/:id/status', auth, (req, res) => {
  const { status } = req.body;
  if (!['published', 'hidden'].includes(status))
    return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ.' });
  const exists = db.prepare('SELECT id FROM reviews WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
  db.prepare('UPDATE reviews SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status, req.params.id);
  res.json({ success: true, message: 'Cập nhật thành công.' });
});

// DELETE /api/reviews/:id
router.delete('/:id', auth, (req, res) => {
  const exists = db.prepare('SELECT id FROM reviews WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Xóa đánh giá thành công.' });
});

module.exports = router;
