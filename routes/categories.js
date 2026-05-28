const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const paginate = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// GET /api/categories
router.get('/', auth, (req, res) => {
  const { page, limit, offset } = paginate(req);
  const search = req.query.search ? `%${req.query.search}%` : '%';
  const status = req.query.status || null;

  let where = 'WHERE name LIKE ?';
  const params = [search];
  if (status) { where += ' AND status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM categories ${where}`).get(...params).cnt;
  const rows = db.prepare(`SELECT * FROM categories ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  res.json({ success: true, data: rows, total, page, limit, pages: Math.ceil(total / limit) });
});

// GET /api/categories/all (no pagination)
router.get('/all', auth, (req, res) => {
  const rows = db.prepare("SELECT id, name, slug FROM categories WHERE status = 'active' ORDER BY name").all();
  res.json({ success: true, data: rows });
});

// GET /api/categories/:id
router.get('/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
  res.json({ success: true, data: row });
});

// POST /api/categories
router.post('/', auth, (req, res) => {
  const { name, slug, description, status } = req.body;
  if (!name || !slug) return res.status(400).json({ success: false, message: 'Tên và slug không được để trống.' });
  try {
    const info = db.prepare('INSERT INTO categories (name, slug, description, status) VALUES (?,?,?,?)').run(name, slug, description || '', status || 'active');
    res.json({ success: true, message: 'Thêm danh mục thành công.', id: info.lastInsertRowid });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Slug đã tồn tại.' });
    throw e;
  }
});

// PUT /api/categories/:id
router.put('/:id', auth, (req, res) => {
  const { name, slug, description, status } = req.body;
  const exists = db.prepare('SELECT id FROM categories WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
  try {
    db.prepare('UPDATE categories SET name=?, slug=?, description=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name, slug, description, status, req.params.id);
    res.json({ success: true, message: 'Cập nhật danh mục thành công.' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Slug đã tồn tại.' });
    throw e;
  }
});

// DELETE /api/categories/:id
router.delete('/:id', auth, (req, res) => {
  const exists = db.prepare('SELECT id FROM categories WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Xóa danh mục thành công.' });
});

module.exports = router;
