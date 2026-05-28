const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

const paginate = (req) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

// GET /api/products
router.get('/', auth, (req, res) => {
  const { page, limit, offset } = paginate(req);
  const search = req.query.search ? `%${req.query.search}%` : '%';
  const category_id = req.query.category_id || null;
  const status = req.query.status || null;

  let where = 'WHERE p.name LIKE ?';
  const params = [search];
  if (category_id) { where += ' AND p.category_id = ?'; params.push(category_id); }
  if (status) { where += ' AND p.status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM products p ${where}`).get(...params).cnt;
  const rows = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${where}
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);
  res.json({ success: true, data: rows, total, page, limit, pages: Math.ceil(total / limit) });
});

// GET /api/products/:id
router.get('/:id', auth, (req, res) => {
  const row = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `).get(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  res.json({ success: true, data: row });
});

// POST /api/products
router.post('/', auth, (req, res) => {
  const { name, slug, description, price, original_price, stock, category_id, brand, status, featured, category, subcategory, badge, story, image, style_use_case, visual_tags } = req.body;
  if (!name || !slug || price == null) return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc.' });
  try {
    const info = db.prepare(`
      INSERT INTO products (name,slug,description,price,original_price,stock,category_id,category,subcategory,badge,story,image,brand,status,featured,style_use_case,visual_tags)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      name, 
      slug, 
      description || '', 
      Number(price), 
      Number(original_price) || 0, 
      Number(stock) || 0, 
      category_id || null, 
      category || '', 
      subcategory || '', 
      badge || '', 
      story || '', 
      image || '', 
      brand || '', 
      status || 'active', 
      featured ? 1 : 0,
      style_use_case || '',
      visual_tags || '[]'
    );
    res.json({ success: true, message: 'Thêm sản phẩm thành công.', id: info.lastInsertRowid });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Slug đã tồn tại.' });
    throw e;
  }
});

// PUT /api/products/:id
router.put('/:id', auth, (req, res) => {
  const { name, slug, description, price, original_price, stock, category_id, brand, status, featured, category, subcategory, badge, story, image, style_use_case, visual_tags } = req.body;
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  try {
    db.prepare(`
      UPDATE products SET name=?,slug=?,description=?,price=?,original_price=?,stock=?,category_id=?,category=?,subcategory=?,badge=?,story=?,image=?,brand=?,status=?,featured=?,style_use_case=?,visual_tags=?,updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(
      name, 
      slug, 
      description, 
      Number(price), 
      Number(original_price) || 0, 
      Number(stock) || 0, 
      category_id || null, 
      category, 
      subcategory, 
      badge, 
      story, 
      image, 
      brand, 
      status, 
      featured ? 1 : 0, 
      style_use_case,
      visual_tags,
      req.params.id
    );
    res.json({ success: true, message: 'Cập nhật sản phẩm thành công.' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ success: false, message: 'Slug đã tồn tại.' });
    throw e;
  }
});

// DELETE /api/products/:id
router.delete('/:id', auth, (req, res) => {
  const exists = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Xóa sản phẩm thành công.' });
});

// PATCH /api/products/:id/restock
router.patch('/:id/restock', auth, (req, res) => {
  const { stock } = req.body;
  if (stock == null || isNaN(stock)) return res.status(400).json({ success: false, message: 'Số lượng kho không hợp lệ.' });
  const product = db.prepare('SELECT id, name FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  
  db.prepare('UPDATE products SET stock = ?, updated_at=CURRENT_TIMESTAMP WHERE id = ?').run(Number(stock), req.params.id);
  res.json({ success: true, message: `Đã nhập kho ${product.name} số lượng mới là ${stock}.` });
});

module.exports = router;
