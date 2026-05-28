const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const paginate = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// GET /api/coupons
router.get('/', auth, (req, res) => {
  const { page, limit, offset } = paginate(req);
  const search = req.query.search ? `%${req.query.search}%` : '%';
  const status = req.query.status || null;

  let where = 'WHERE (code LIKE ? OR name LIKE ?)';
  const params = [search, search];
  if (status) { where += ' AND status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM coupons ${where}`).get(...params).cnt;
  const rows = db.prepare(`SELECT * FROM coupons ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  res.json({ success: true, data: rows, total, page, limit, pages: Math.ceil(total / limit) });
});

// GET /api/coupons/:id
router.get('/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá.' });
  res.json({ success: true, data: row });
});

// POST /api/coupons
router.post('/', auth, (req, res) => {
  const { code, name, type, value, min_order, max_discount, usage_limit, start_date, end_date, status } = req.body;
  if (!code || !name || !type || value == null) return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc.' });
  if (!['percent', 'fixed'].includes(type)) return res.status(400).json({ success: false, message: 'Loại giảm giá không hợp lệ.' });
  try {
    const info = db.prepare(`
      INSERT INTO coupons (code,name,type,value,min_order,max_discount,usage_limit,start_date,end_date,status)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(code.toUpperCase(), name, type, Number(value), Number(min_order) || 0, max_discount ? Number(max_discount) : null, usage_limit ? Number(usage_limit) : null, start_date || null, end_date || null, status || 'active');
    res.json({ success: true, message: 'Tạo mã giảm giá thành công.', id: info.lastInsertRowid });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Mã coupon đã tồn tại.' });
    throw e;
  }
});

// PUT /api/coupons/:id
router.put('/:id', auth, (req, res) => {
  const { code, name, type, value, min_order, max_discount, usage_limit, start_date, end_date, status } = req.body;
  const exists = db.prepare('SELECT id FROM coupons WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá.' });
  try {
    db.prepare(`
      UPDATE coupons SET code=?,name=?,type=?,value=?,min_order=?,max_discount=?,usage_limit=?,start_date=?,end_date=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).run(code.toUpperCase(), name, type, Number(value), Number(min_order) || 0, max_discount ? Number(max_discount) : null, usage_limit ? Number(usage_limit) : null, start_date || null, end_date || null, status, req.params.id);
    res.json({ success: true, message: 'Cập nhật mã giảm giá thành công.' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Mã coupon đã tồn tại.' });
    throw e;
  }
});

// DELETE /api/coupons/:id
router.delete('/:id', auth, (req, res) => {
  const exists = db.prepare('SELECT id FROM coupons WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá.' });
  db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Xóa mã giảm giá thành công.' });
});

// PATCH /api/coupons/:id/toggle
router.patch('/:id/toggle', auth, (req, res) => {
  const coupon = db.prepare('SELECT id, status FROM coupons WHERE id = ?').get(req.params.id);
  if (!coupon) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá.' });
  const newStatus = coupon.status === 'active' ? 'inactive' : 'active';
  db.prepare('UPDATE coupons SET status=? WHERE id=?').run(newStatus, req.params.id);
  res.json({ success: true, message: 'Cập nhật thành công.', status: newStatus });
});

module.exports = router;
