const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');

// GET /api/stats/overview
router.get('/overview', auth, (req, res) => {
  const totalRevenue = db.prepare(`SELECT COALESCE(SUM(total),0) as v FROM orders WHERE status='delivered'`).get().v;
  const totalOrders  = db.prepare(`SELECT COUNT(*) as v FROM orders`).get().v;
  const totalProducts= db.prepare(`SELECT COUNT(*) as v FROM products`).get().v;
  const totalUsers   = db.prepare(`SELECT COUNT(*) as v FROM users`).get().v;
  const pendingOrders= db.prepare(`SELECT COUNT(*) as v FROM orders WHERE status='pending'`).get().v;
  const lowStock     = db.prepare(`SELECT COUNT(*) as v FROM products WHERE stock < 10`).get().v;
  const totalReviews = db.prepare(`SELECT COUNT(*) as v FROM reviews WHERE status='published'`).get().v;
  const activeCoupons= db.prepare(`SELECT COUNT(*) as v FROM coupons WHERE status='active'`).get().v;

  const avgOrderValue = db.prepare(`SELECT COALESCE(AVG(total), 0) as v FROM orders WHERE status='delivered'`).get().v;
  const successRate = db.prepare(`SELECT CASE WHEN COUNT(*) = 0 THEN 0 ELSE (COUNT(CASE WHEN status='delivered' THEN 1 END) * 100 / COUNT(*)) END as v FROM orders`).get().v;
  const outOfStock = db.prepare(`SELECT COUNT(*) as v FROM products WHERE stock = 0`).get().v;
  const activeUsers = db.prepare(`SELECT COUNT(*) as v FROM users WHERE status='active'`).get().v;
  const avgRating = db.prepare(`SELECT COALESCE(AVG(rating), 0) as v FROM reviews WHERE status='published'`).get().v;
  const totalCouponsUsed = db.prepare(`SELECT COALESCE(SUM(used_count), 0) as v FROM coupons`).get().v;

  res.json({
    success: true,
    data: { 
      totalRevenue, totalOrders, totalProducts, totalUsers, pendingOrders, lowStock, totalReviews, activeCoupons,
      avgOrderValue, successRate, outOfStock, activeUsers, avgRating, totalCouponsUsed
    }
  });
});

// GET /api/stats/revenue  (last 12 months)
router.get('/revenue', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT strftime('%Y-%m', created_at) as month,
           COALESCE(SUM(total),0) as revenue,
           COUNT(*) as orders
    FROM orders WHERE status = 'delivered'
    GROUP BY month ORDER BY month DESC LIMIT 12
  `).all();
  res.json({ success: true, data: rows.reverse() });
});

// GET /api/stats/orders-by-status
router.get('/orders-by-status', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT status, COUNT(*) as count FROM orders GROUP BY status
  `).all();
  res.json({ success: true, data: rows });
});

// GET /api/stats/top-products
router.get('/top-products', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT id, name, sold, price, stock FROM products
    ORDER BY sold DESC LIMIT 8
  `).all();
  res.json({ success: true, data: rows });
});

// GET /api/stats/top-categories
router.get('/top-categories', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT c.name, COUNT(p.id) as product_count, COALESCE(SUM(p.sold),0) as total_sold
    FROM categories c LEFT JOIN products p ON c.id = p.category_id
    GROUP BY c.id ORDER BY total_sold DESC
  `).all();
  res.json({ success: true, data: rows });
});

// GET /api/stats/recent-orders
router.get('/recent-orders', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT id, order_code, user_name, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 8
  `).all();
  res.json({ success: true, data: rows });
});

// GET /api/stats/top-vip-customers
router.get('/top-vip-customers', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT user_name, user_email, COUNT(*) as total_orders, COALESCE(SUM(total), 0) as total_spent
    FROM orders
    WHERE status = 'delivered'
    GROUP BY user_email
    ORDER BY total_spent DESC
    LIMIT 5
  `).all();
  res.json({ success: true, data: rows });
});

// GET /api/stats/vip-purchase-history
router.get('/vip-purchase-history', auth, (req, res) => {
  const email = req.query.email;
  if (!email) return res.status(400).json({ success: false, message: 'Thiếu email khách hàng.' });
  
  const orders = db.prepare(`
    SELECT id, order_code, total, created_at, items
    FROM orders
    WHERE user_email = ? AND status = 'delivered'
    ORDER BY created_at DESC
  `).all(email);
  
  let purchasedItems = [];
  orders.forEach(o => {
    try {
      const items = JSON.parse(o.items || '[]');
      items.forEach(item => {
        purchasedItems.push({
          name: item.name,
          qty: item.qty,
          price: item.price,
          order_code: o.order_code,
          date: o.created_at
        });
      });
    } catch (e) {
      console.error(e);
    }
  });
  
  res.json({ success: true, data: purchasedItems });
});

module.exports = router;
