const router = require('express').Router();
const db = require('../database');
const auth = require('../middleware/auth');
const path = require('path');

// GET /api/settings/public (Public settings, no authentication needed)
router.get('/public', (req, res) => {
  try {
    const keys = ['store_name', 'store_hotline', 'store_email', 'store_address', 'theme_color', 'maintenance_mode', 'banners'];
    const rows = db.prepare(`SELECT key, value FROM settings WHERE key IN (${keys.map(() => '?').join(',')})`).all(keys);
    const config = {};
    
    // Set standard defaults if missing
    config.theme_color = '#7C3AED';
    config.maintenance_mode = 'false';
    
    rows.forEach(r => {
      let val = r.value;
      try {
        if ((val.startsWith('[') && val.endsWith(']')) || (val.startsWith('{') && val.endsWith('}'))) {
          val = JSON.parse(val);
        }
      } catch (e) {}
      config[r.key] = val;
    });
    
    res.json({ success: true, data: config });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/settings (Full administrative settings, auth required)
router.get('/', auth, (req, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const config = {
      theme_color: '#7C3AED',
      maintenance_mode: 'false'
    };
    rows.forEach(r => {
      let val = r.value;
      try {
        if ((val.startsWith('[') && val.endsWith(']')) || (val.startsWith('{') && val.endsWith('}'))) {
          val = JSON.parse(val);
        }
      } catch (e) {}
      config[r.key] = val;
    });
    res.json({ success: true, data: config });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/settings (Update administrative settings, auth required)
router.put('/', auth, (req, res) => {
  try {
    const updateQuery = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    
    const runUpdates = db.transaction((configs) => {
      for (const k of Object.keys(configs)) {
        let val = configs[k];
        if (typeof val === 'object') {
          val = JSON.stringify(val);
        } else {
          val = String(val);
        }
        updateQuery.run(k, val);
      }
    });

    runUpdates(req.body);

    res.json({ success: true, message: 'Cập nhật cấu hình thành công!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/settings/backup (Download full SQLite database backup, auth required)
router.get('/backup', auth, (req, res) => {
  try {
    const dbPath = path.join(__dirname, '..', 'data', 'admin.db');
    res.download(dbPath, 'webadmin_database_backup.db');
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi tải file sao lưu: ' + err.message });
  }
});

// POST /api/settings/console (Console commands, auth required)
router.post('/console', auth, (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ success: false, message: 'Lệnh không được để trống.' });

  const cmd = command.trim().toLowerCase();
  try {
    if (cmd === 'system') {
      const dbSize = db.prepare('SELECT page_count * page_size AS size FROM pragma_page_count(), pragma_page_size()').get().size;
      const sizeKB = (dbSize / 1024).toFixed(2);
      return res.json({
        success: true,
        output: [
          `🔋 Trạng thái Máy chủ: Đang hoạt động (ONLINE)`,
          `📡 Môi trường phát triển: Node.js ${process.version}`,
          `📦 Cơ sở dữ liệu: SQLite 3 (better-sqlite3 WAL Mode)`,
          `💾 Dung lượng database hiện tại: ${sizeKB} KB`,
          `⏱️ Máy chủ Uptime: ${(process.uptime() / 60).toFixed(2)} phút`,
          `🔐 Phiên làm việc Admin: JWT Token mã hóa RSA-256`
        ]
      });
    }

    if (cmd === 'db-size' || cmd === 'db') {
      const prod = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
      const cat = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
      const ord = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
      const usr = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
      const rev = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
      const cpn = db.prepare('SELECT COUNT(*) as count FROM coupons').get().count;
      
      return res.json({
        success: true,
        output: [
          `📊 THỐNG KÊ CƠ SỞ DỮ LIỆU JAPANO:`,
          `  🔹 Danh mục (Categories): ${cat} bản ghi`,
          `  🔹 Sản phẩm (Products): ${prod} bản ghi`,
          `  🔹 Đơn hàng (Orders): ${ord} bản ghi`,
          `  🔹 Người dùng (Users): ${usr} bản ghi`,
          `  🔹 Đánh giá (Reviews): ${rev} bản ghi`,
          `  🔹 Mã giảm giá (Coupons): ${cpn} bản ghi`
        ]
      });
    }

    return res.status(400).json({ success: false, message: `Lệnh '${command}' không hợp lệ. Hãy gõ 'help' để xem danh sách lệnh.` });
  } catch (err) {
    res.status(500).json({ success: false, output: [`❌ Lỗi thực thi lệnh: ${err.message}`] });
  }
});

module.exports = router;
