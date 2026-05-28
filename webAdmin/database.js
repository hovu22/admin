const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'data', 'admin.db');
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}

const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Create Tables ────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL UNIQUE,
    password   TEXT    NOT NULL,
    avatar     TEXT    DEFAULT NULL,
    role       TEXT    NOT NULL DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS categories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    description TEXT,
    image       TEXT,
    status      TEXT    NOT NULL DEFAULT 'active',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT    NOT NULL,
    slug           TEXT    NOT NULL UNIQUE,
    description    TEXT,
    price          REAL    NOT NULL DEFAULT 0,
    original_price REAL    DEFAULT 0,
    stock          INTEGER NOT NULL DEFAULT 100,
    sold           INTEGER NOT NULL DEFAULT 0,
    category_id    INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    category       TEXT,
    subcategory    TEXT,
    badge          TEXT,
    story          TEXT,
    image          TEXT,
    images         TEXT    DEFAULT '[]',
    brand          TEXT,
    status         TEXT    NOT NULL DEFAULT 'active',
    featured       INTEGER NOT NULL DEFAULT 0,
    style_use_case TEXT,
    visual_tags    TEXT,
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL UNIQUE,
    phone      TEXT,
    address    TEXT,
    avatar     TEXT,
    status     TEXT    NOT NULL DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code     TEXT    NOT NULL UNIQUE,
    user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name      TEXT,
    user_email     TEXT,
    user_phone     TEXT,
    address        TEXT,
    items          TEXT    NOT NULL DEFAULT '[]',
    subtotal       REAL    NOT NULL DEFAULT 0,
    discount       REAL    NOT NULL DEFAULT 0,
    shipping_fee   REAL    NOT NULL DEFAULT 0,
    total          REAL    NOT NULL DEFAULT 0,
    coupon_code    TEXT,
    payment_method TEXT    NOT NULL DEFAULT 'cod',
    payment_status TEXT    NOT NULL DEFAULT 'pending',
    status         TEXT    NOT NULL DEFAULT 'pending',
    note           TEXT,
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS coupons (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    code         TEXT    NOT NULL UNIQUE,
    name         TEXT    NOT NULL,
    type         TEXT    NOT NULL DEFAULT 'percent',
    value        REAL    NOT NULL DEFAULT 0,
    min_order    REAL    NOT NULL DEFAULT 0,
    max_discount REAL    DEFAULT NULL,
    usage_limit  INTEGER DEFAULT NULL,
    used_count   INTEGER NOT NULL DEFAULT 0,
    start_date   DATETIME,
    end_date     DATETIME,
    status       TEXT    NOT NULL DEFAULT 'active',
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name  TEXT,
    user_email TEXT,
    rating     INTEGER NOT NULL DEFAULT 5,
    comment    TEXT,
    images     TEXT    DEFAULT '[]',
    status     TEXT    NOT NULL DEFAULT 'published',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    key   TEXT    NOT NULL UNIQUE,
    value TEXT    NOT NULL
  );
`);

// Seed default configurations
const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get().count;
if (settingsCount === 0) {
  const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  insertSetting.run('store_name', 'JAPANO STORE');
  insertSetting.run('store_hotline', '1900 8899');
  insertSetting.run('store_email', 'contact@japano.vn');
  insertSetting.run('store_address', '125 Đồng Khởi, Bến Nghé, Quận 1, TP. Hồ Chí Minh');
  insertSetting.run('shipping_default', '25000');
  insertSetting.run('shipping_free_threshold', '500000');
  insertSetting.run('vip_point_rate', '1');
  insertSetting.run('maintenance_mode', 'false');
  insertSetting.run('theme_color', '#7C3AED');
  insertSetting.run('banners', JSON.stringify([
    'https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&auto=format&fit=crop&q=80'
  ]));
}

// ─── Seed Data ────────────────────────────────────────────────────────────────
const adminExists = db.prepare('SELECT id FROM admins WHERE email = ?').get('admin@webadmin.com');
if (!adminExists) {
  const hash = bcrypt.hashSync('Admin@123', 10);
  db.prepare(`INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)`).run(
    'Super Admin', 'admin@webadmin.com', hash, 'superadmin'
  );

  // Categories
  const cats = [
    { name: 'Thời trang (clothing)', slug: 'clothing', description: 'Trang phục & Phụ kiện thời trang' },
    { name: 'Đồ gia dụng (home-items)', slug: 'home-items', description: 'Đồ dùng gia đình & Decor' },
    { name: 'Dụng cụ (tools)', slug: 'tools', description: 'Dụng cụ & Đồ thủ công' },
    { name: 'Thẻ bài (cards)', slug: 'cards', description: 'Thẻ bài sưu tầm & Phụ kiện' },
  ];
  const insertCat = db.prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)');
  cats.forEach(c => insertCat.run(c.name, c.slug, c.description));

  // Category mapping
  const categoryMap = {
    'clothing': 1,
    'home-items': 2,
    'tools': 3,
    'cards': 4
  };

  // Full 60 user products dataset
  const products = [
    {
      id: 'p1',
      badge: 'Traditional',
      category: 'clothing',
      description: 'Áo khoác haori linen mềm, phù hợp phối cùng váy hoặc quần suông.',
      image: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=900&q=80',
      name: 'Haori Linen Nadeshiko',
      price: 1290000,
      story: 'Lấy cảm hứng từ lớp áo khoác nhẹ trong trang phục Nhật cổ, sản phẩm được làm mới để mặc hằng ngày.',
      subcategory: 'japan-traditional'
    },
    {
      id: 'p2',
      badge: '',
      category: 'clothing',
      description: 'Form mềm, màu kem dễ phối, hợp đi học, đi làm và cafe.',
      image: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80',
      name: 'Áo sơ mi nữ Kyoto Cream',
      price: 520000,
      story: 'Một chiếc áo tối giản như trang giấy washi, dành cho những ngày cần sự thanh lịch nhẹ nhàng.',
      subcategory: 'women-tops'
    },
    {
      id: 'p3',
      badge: '',
      category: 'clothing',
      description: 'Hoodie navy dày vừa, dễ phối cùng quần cargo hoặc jean.',
      image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=900&q=80',
      name: 'Hoodie nam Gunjo Navy',
      price: 690000,
      story: 'Màu xanh Gunjo lấy cảm hứng từ tranh cổ Nhật, phối lại thành streetwear hiện đại.',
      subcategory: 'men-tops'
    },
    {
      id: 'p4',
      badge: 'Gift',
      category: 'clothing',
      description: 'Áo dài lụa nhẹ, phù hợp lễ, Tết và chụp ảnh.',
      image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80',
      name: 'Áo dài Lụa Trăng Non',
      price: 1480000,
      story: 'Kết hợp đường nét truyền thống Việt Nam với bảng màu trầm ấm của JAPANO.',
      subcategory: 'vietnam-traditional'
    },
    {
      id: 'p5',
      badge: '',
      category: 'clothing',
      description: 'Set cosplay lấy cảm hứng anime, có thể mặc dạng streetwear.',
      image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=900&q=80',
      name: 'Cosplay Akatsuki Street Set',
      price: 980000,
      story: 'Dành cho người thích anime nhưng vẫn muốn outfit có thể xuất hiện ngoài đời thường.',
      subcategory: 'cosplay'
    },
    {
      id: 'p6',
      badge: '',
      category: 'clothing',
      description: 'Set đồ trẻ em màu vui, phù hợp 1/6 hoặc lễ hội.',
      image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80',
      name: 'Set trẻ em Matsuri',
      price: 450000,
      story: 'Lấy cảm hứng từ mùa lễ hội hè, tạo cảm giác vui tươi và an toàn cho trẻ.',
      subcategory: 'kids'
    },
    {
      id: 'p7',
      badge: '',
      category: 'home-items',
      description: 'Bộ tách trà, muỗng và khay nhỏ theo phong cách Nhật.',
      image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=80',
      name: 'Bộ trà Matcha nhà JAPANO',
      price: 760000,
      story: 'Một khoảng lặng buổi chiều được thu nhỏ trong bộ trà màu đất nung.',
      subcategory: 'tableware'
    },
    {
      id: 'p8',
      badge: '',
      category: 'home-items',
      description: 'Sổ tay bìa mềm, giấy dày, hợp làm quà 20/11.',
      image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80',
      name: 'Sổ tay Sakura Notes',
      price: 120000,
      story: 'Mỗi trang giấy được thiết kế như một tấm thiệp nhỏ dành cho suy nghĩ tử tế.',
      subcategory: 'stationery'
    },
    {
      id: 'p9',
      badge: '',
      category: 'home-items',
      description: 'Balo canvas nhẹ, nhiều ngăn, hợp đi học và du lịch.',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
      name: 'Balo Canvas Tanuki',
      price: 640000,
      story: 'Tanuki là linh vật vui vẻ, chiếc balo này dành cho những chuyến đi tự do.',
      subcategory: 'bags'
    },
    {
      id: 'p10',
      badge: '',
      category: 'tools',
      description: 'Dao mini cân bằng tốt, hợp bếp nhỏ và người mới nấu.',
      image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
      name: 'Dao bếp Santoku Mini',
      price: 880000,
      story: 'Lấy tinh thần tỉ mỉ của bếp Nhật, tối ưu cho thao tác gọn và an toàn.',
      subcategory: 'kitchen-tools'
    },
    {
      id: 'p11',
      badge: '',
      category: 'tools',
      description: 'Bộ cọ đa kích cỡ cho vẽ, mô hình và handmade.',
      image: 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=900&q=80',
      name: 'Bộ cọ vẽ Ukiyo Craft',
      price: 260000,
      story: 'Cảm hứng từ nét cọ ukiyo-e, dành cho người thích tự tay làm đồ đẹp.',
      subcategory: 'craft-tools'
    },
    {
      id: 'p12',
      badge: '',
      category: 'tools',
      description: 'Hộp đựng thẻ chắc chắn, màu đỏ Suoh.',
      image: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?auto=format&fit=crop&w=900&q=80',
      name: 'Deck Box Gunpla Red',
      price: 190000,
      story: 'Một chiếc hộp nhỏ bảo vệ những lá bài có câu chuyện lớn.',
      subcategory: 'card-tools'
    },
    {
      id: 'p13',
      badge: 'Holo',
      category: 'cards',
      description: 'Thẻ Pokémon phong cách holo, phù hợp sưu tầm và tặng trẻ em.',
      image: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?auto=format&fit=crop&w=900&q=80',
      name: 'Pokémon Pikachu Holo Card',
      price: 350000,
      story: 'Pikachu là ký ức tuổi thơ của nhiều người, lá bài này giữ lại niềm vui đó trong ánh holographic.',
      subcategory: 'pokemon'
    },
    {
      id: 'p14',
      badge: '',
      category: 'cards',
      description: 'Deck cơ bản cho người mới chơi Yu-Gi-Oh!.',
      image: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&w=900&q=80',
      name: 'Yu-Gi-Oh! Starter Deck',
      price: 420000,
      story: 'Dành cho khoảnh khắc bắt đầu một trận đấu đầu tiên với bạn bè.',
      subcategory: 'yugioh'
    },
    {
      id: 'p15',
      badge: '',
      category: 'cards',
      description: 'Set thẻ lấy cảm hứng One Piece Card Game.',
      image: 'https://images.unsplash.com/photo-1605902711622-cfb43c4437d1?auto=format&fit=crop&w=900&q=80',
      name: 'One Piece Leader Pack',
      price: 390000,
      story: 'Mỗi lá bài như một mảnh hải trình, dành cho người thích phiêu lưu.',
      subcategory: 'one-piece'
    },
    {
      id: 'p16',
      badge: '',
      category: 'cards',
      description: 'Album 9 ô bảo vệ thẻ bài, bìa hoa sakura.',
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
      name: 'Binder Album Sakura 9-Pocket',
      price: 240000,
      story: 'Không chỉ cất thẻ, album còn là cách kể lại hành trình sưu tầm.',
      subcategory: 'card-accessories'
    },
    {
      id: 'p17',
      badge: 'New',
      category: 'clothing',
      description: 'Áo croptop hồng trầm, hợp váy chữ A hoặc quần jean lưng cao.',
      image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=80',
      name: 'Áo croptop Nadeshiko Pink',
      price: 390000,
      story: 'Sắc hồng Nadeshiko được làm dịu để dễ mặc hằng ngày nhưng vẫn nổi bật trong ảnh.',
      subcategory: 'women-tops',
      styleUseCase: 'đi chơi, cafe, sinh nhật',
      visualTags: JSON.stringify(["hồng trầm", "nữ tính", "street casual", "dễ phối"])
    },
    {
      id: 'p18',
      badge: '',
      category: 'clothing',
      description: 'Quần suông đen tôn dáng, phối đẹp với áo kem, áo hồng hoặc cardigan.',
      image: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80',
      name: 'Quần suông nữ Sumi Black',
      price: 560000,
      story: 'Lấy cảm hứng từ nét mực sumi, chiếc quần tạo nền tối để áo và phụ kiện nổi bật.',
      subcategory: 'women-bottoms',
      styleUseCase: 'đi học, đi làm, đi chơi',
      visualTags: JSON.stringify(["đen", "suông", "tối giản", "tôn dáng"])
    },
    {
      id: 'p19',
      badge: 'Basic',
      category: 'clothing',
      description: 'Sơ mi nam màu kem, chất mềm, dễ phối cùng quần navy, kaki hoặc jean.',
      image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=900&q=80',
      name: 'Sơ mi nam Waso Cream',
      price: 590000,
      story: 'Màu kem giấy washi đem lại cảm giác sạch, nhẹ và trưởng thành.',
      subcategory: 'men-tops',
      styleUseCase: 'đi làm, hẹn hò, gặp đối tác',
      visualTags: JSON.stringify(["kem", "basic", "nam", "thanh lịch"])
    },
    {
      id: 'p20',
      badge: '',
      category: 'clothing',
      description: 'Quần cargo nâu đất nhiều túi, hợp hoodie navy, áo trắng và sneaker.',
      image: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80',
      name: 'Quần cargo nam Kuri Brown',
      price: 720000,
      story: 'Sắc nâu Kuri gợi cảm giác bền bỉ, hợp người thích streetwear có tính ứng dụng.',
      subcategory: 'men-bottoms',
      styleUseCase: 'đi chơi, du lịch, hoạt động ngoài trời',
      visualTags: JSON.stringify(["nâu đất", "cargo", "nam", "streetwear"])
    },
    {
      id: 'p21',
      badge: '',
      category: 'clothing',
      description: 'Cardigan mềm màu be hồng, khoác ngoài áo croptop hoặc sơ mi.',
      image: 'https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&w=900&q=80',
      name: 'Cardigan Sakura Mist',
      price: 790000,
      story: 'Nhẹ như sương hoa anh đào, chiếc cardigan giúp outfit mềm và có chiều sâu hơn.',
      subcategory: 'outerwear',
      styleUseCase: 'đi cafe, đi học, chụp ảnh',
      visualTags: JSON.stringify(["be hồng", "mềm", "layer", "nữ tính"])
    },
    {
      id: 'p22',
      badge: '',
      category: 'clothing',
      description: 'Sneaker trắng tối giản, hợp gần như mọi set đồ JAPANO.',
      image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80',
      name: 'Sneaker trắng Shiro Walk',
      price: 840000,
      story: 'Shiro nghĩa là trắng, một đôi giày làm nền sạch cho các lớp màu Nhật cổ.',
      subcategory: 'footwear',
      styleUseCase: 'đi học, đi chơi, du lịch',
      visualTags: JSON.stringify(["trắng", "tối giản", "sneaker", "đa dụng"])
    },
    {
      id: 'p23',
      badge: 'Accessory',
      category: 'home-items',
      description: 'Túi mini đỏ Suoh, tạo điểm nhấn cho outfit kem, đen hoặc navy.',
      image: 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=900&q=80',
      name: 'Túi đeo chéo Suoh Mini',
      price: 460000,
      story: 'Một chấm đỏ cổ điển có thể kéo cả set đồ trở nên có chủ đích.',
      subcategory: 'bags',
      styleUseCase: 'đi chơi, hẹn hò, lễ hội',
      visualTags: JSON.stringify(["đỏ suoh", "mini bag", "điểm nhấn", "phụ kiện"])
    },
    {
      id: 'p24',
      badge: '',
      category: 'clothing',
      description: 'Khăn cổ họa tiết asanoha, hợp phối áo sơ mi, haori hoặc cardigan.',
      image: 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=900&q=80',
      name: 'Khăn cổ Asanoha Beige',
      price: 210000,
      story: 'Họa tiết lá gai Nhật biểu tượng cho sự phát triển, phù hợp làm quà nhỏ tinh tế.',
      subcategory: 'fashion-accessories',
      styleUseCase: 'quà tặng, outfit mùa lạnh',
      visualTags: JSON.stringify(["be", "họa tiết Nhật", "khăn", "quà tặng"])
    },
    {
      id: 'p25',
      badge: '',
      category: 'home-items',
      description: 'Đèn trang trí bàn ánh ấm, hợp góc học tập, phòng ngủ hoặc chụp sản phẩm.',
      image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80',
      name: 'Đèn lồng bàn Sakura Glow',
      price: 380000,
      story: 'Ánh sáng ấm giúp những món đồ nhỏ có cảm giác như đang ở một lễ hội đêm.',
      subcategory: 'decor',
      styleUseCase: 'decor phòng, chụp ảnh sản phẩm',
      visualTags: JSON.stringify(["đèn", "decor", "ánh ấm", "sakura"])
    },
    {
      id: 'p26',
      badge: '',
      category: 'home-items',
      description: 'Hộp bento và đũa đi kèm, thiết kế mèo may mắn dễ thương.',
      image: 'https://images.unsplash.com/photo-1523906630133-f6934a1ab2b9?auto=format&fit=crop&w=900&q=80',
      name: 'Set Bento Mèo Maneki',
      price: 330000,
      story: 'Maneki-neko xuất hiện như lời chúc nhỏ mỗi bữa trưa.',
      subcategory: 'tableware',
      styleUseCase: 'đi học, đi làm, quà tặng',
      visualTags: JSON.stringify(["bento", "mèo", "đồ dùng", "dễ thương"])
    },
    {
      id: 'p27',
      badge: '',
      category: 'home-items',
      description: 'Ốp tai nghe màu hồng sakura, hợp set đồ trẻ trung và quà nhỏ.',
      image: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=80',
      name: 'Tai nghe Sakura Pod Case',
      price: 180000,
      story: 'Một món phụ kiện nhỏ giúp đồ công nghệ bớt khô cứng và gần với thời trang hơn.',
      subcategory: 'tech-small',
      styleUseCase: 'quà nhỏ, dùng hằng ngày',
      visualTags: JSON.stringify(["hồng", "công nghệ nhỏ", "phụ kiện", "sakura"])
    },
    {
      id: 'p28',
      badge: '',
      category: 'tools',
      description: 'Khuôn cơm tam giác, dễ làm bento, phù hợp trẻ em và picnic.',
      image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
      name: 'Bộ khuôn cơm Onigiri',
      price: 150000,
      story: 'Một dụng cụ nhỏ để biến bữa cơm thành kỷ niệm dễ thương.',
      subcategory: 'kitchen-tools',
      styleUseCase: 'nấu ăn, picnic, chuẩn bị quà 1/6',
      visualTags: JSON.stringify(["bếp", "onigiri", "bento", "gia đình"])
    },
    {
      id: 'p29',
      badge: '',
      category: 'tools',
      description: 'Bộ làm charm nhân vật, có móc khóa, nhựa trong và sticker.',
      image: 'https://images.unsplash.com/photo-1517971071642-34a2d3ecc9cd?auto=format&fit=crop&w=900&q=80',
      name: 'Kit handmade Charm Anime',
      price: 230000,
      story: 'Tự làm một món phụ kiện nhỏ cho nhân vật yêu thích sẽ khiến món đồ có câu chuyện riêng.',
      subcategory: 'craft-tools',
      styleUseCase: 'làm quà, trang trí balo',
      visualTags: JSON.stringify(["handmade", "anime", "móc khóa", "DIY"])
    },
    {
      id: 'p30',
      badge: '',
      category: 'tools',
      description: 'Giá đỡ điện thoại màu đỏ torii, hợp xem anime, livestream hoặc chơi game.',
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
      name: 'Stand điện thoại Torii Red',
      price: 190000,
      story: 'Lấy hình ảnh cổng torii làm điểm nhấn cho góc bàn gaming.',
      subcategory: 'gaming-tools',
      styleUseCase: 'gaming, học online, xem phim',
      visualTags: JSON.stringify(["đỏ", "gaming", "điện thoại", "góc bàn"])
    },
    {
      id: 'p31',
      badge: '',
      category: 'tools',
      description: 'Bộ chăm wig gồm lược, xịt giữ nếp và kẹp tóc cosplay.',
      image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80',
      name: 'Wig Care Cosplay Kit',
      price: 320000,
      story: 'Một bộ cosplay đẹp bắt đầu từ phần tóc gọn và giữ form tốt.',
      subcategory: 'cosplay-tools',
      styleUseCase: 'cosplay, lễ hội, chụp ảnh',
      visualTags: JSON.stringify(["cosplay", "wig", "anime", "dụng cụ"])
    },
    {
      id: 'p32',
      badge: 'Pika',
      category: 'cards',
      description: 'Booster Pokémon tông pastel, hợp sưu tầm hoặc quà 1/6.',
      image: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?auto=format&fit=crop&w=900&q=80',
      name: 'Pokémon Booster Pastel Pack',
      price: 260000,
      story: 'Mỗi pack mở ra một khoảnh khắc bất ngờ, giống cảm giác nhận quà tuổi thơ.',
      subcategory: 'pokemon',
      styleUseCase: 'quà 1/6, sưu tầm',
      visualTags: JSON.stringify(["pokemon", "pikachu", "booster", "trẻ em"])
    },
    {
      id: 'p33',
      badge: '',
      category: 'cards',
      description: 'Gói thẻ chủ đề pháp sư, hợp người mới xây deck.',
      image: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&w=900&q=80',
      name: 'Yu-Gi-Oh! Spellcaster Pack',
      price: 370000,
      story: 'Một chủ đề dễ bắt đầu nhưng vẫn có cá tính mạnh trên bàn đấu.',
      subcategory: 'yugioh',
      styleUseCase: 'chơi thẻ, sưu tầm',
      visualTags: JSON.stringify(["yugioh", "deck", "spellcaster", "game"])
    },
    {
      id: 'p34',
      badge: 'Rare',
      category: 'cards',
      description: 'Thẻ holo Dragon Ball chủ đề chiến binh Saiyan.',
      image: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&w=900&q=80',
      name: 'Dragon Ball Saiyan Holo',
      price: 410000,
      story: 'Ánh holo làm cảm giác năng lượng bùng nổ rõ hơn khi trưng bày.',
      subcategory: 'dragon-ball',
      styleUseCase: 'sưu tầm, quà fan anime',
      visualTags: JSON.stringify(["dragon ball", "holo", "rare", "anime"])
    },
    {
      id: 'p35',
      badge: '',
      category: 'cards',
      description: 'Sleeve bảo vệ thẻ bài, họa tiết kho báu hải tặc.',
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
      name: 'One Piece Treasure Sleeve',
      price: 160000,
      story: 'Bảo vệ lá bài cũng là bảo vệ chuyến phiêu lưu của bộ sưu tập.',
      subcategory: 'card-accessories',
      styleUseCase: 'bảo vệ thẻ, trưng bày',
      visualTags: JSON.stringify(["sleeve", "one piece", "phụ kiện thẻ", "bảo vệ"])
    },
    {
      id: 'p36',
      badge: 'Kids',
      category: 'clothing',
      description: 'Áo thun trẻ em màu vàng dịu, dễ phối cùng quần short và sneaker.',
      image: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=900&q=80',
      name: 'Áo thun trẻ em Pikachu Smile',
      price: 290000,
      story: 'Màu vàng vui như một nụ cười, phù hợp những dịp tặng quà cho trẻ.',
      subcategory: 'kids',
      styleUseCase: '1/6, sinh nhật, đi chơi',
      visualTags: JSON.stringify(["trẻ em", "vàng", "pikachu mood", "quà"])
    },
    {
      id: 'p37',
      badge: 'Cozy',
      category: 'clothing',
      description: 'Áo len màu yến mạch, cổ tròn mềm, hợp mùa lạnh và ảnh ngoài trời.',
      image: 'https://images.unsplash.com/photo-1543087903-1ac2ec7aa8c5?auto=format&fit=crop&w=900&q=80',
      name: 'Áo len nữ Hokkaido Oat',
      price: 680000,
      story: 'Lấy cảm hứng từ tuyết Hokkaido, chiếc áo tạo cảm giác ấm nhưng không nặng nề.',
      subcategory: 'women-tops',
      styleUseCase: 'đi học, đi cafe, Noel',
      visualTags: JSON.stringify(["oat", "ấm", "nữ", "mùa lạnh"])
    },
    {
      id: 'p38',
      badge: '',
      category: 'clothing',
      description: 'Váy midi navy, dáng rơi nhẹ, phối đẹp với sơ mi kem hoặc cardigan.',
      image: 'https://images.unsplash.com/photo-1551163943-3f7e3eeed6e9?auto=format&fit=crop&w=900&q=80',
      name: 'Váy midi Fuji Navy',
      price: 730000,
      story: 'Sắc navy trầm như bóng núi Fuji khi chiều xuống, dễ mặc nhưng vẫn có chiều sâu.',
      subcategory: 'women-bottoms',
      styleUseCase: 'đi làm, hẹn hò, lễ hội',
      visualTags: JSON.stringify(["navy", "midi", "thanh lịch", "nữ"])
    },
    {
      id: 'p39',
      badge: 'Street',
      category: 'clothing',
      description: 'Bomber đen form rộng, hợp hoodie, cargo and sneaker trắng.',
      image: 'https://images.unsplash.com/photo-1520975922284-8b456906c813?auto=format&fit=crop&w=900&q=80',
      name: 'Áo khoác bomber Kuro Street',
      price: 1190000,
      story: 'Kuro là sắc đen đô thị, dành cho người muốn outfit mạnh nhưng gọn.',
      subcategory: 'outerwear',
      styleUseCase: 'đi chơi, chụp ảnh đêm, gaming event',
      visualTags: JSON.stringify(["đen", "bomber", "streetwear", "nam nữ"])
    },
    {
      id: 'p40',
      badge: 'Matsuri',
      category: 'clothing',
      description: 'Yukata xanh dịu, hợp lễ hội hè, chụp ảnh và concept Nhật cổ.',
      image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80',
      name: 'Yukata mùa hè Aoi Blue',
      price: 1680000,
      story: 'Aoi gợi màu lá non và bầu trời mùa hè trong các lễ hội matsuri.',
      subcategory: 'japan-traditional',
      styleUseCase: 'lễ hội, du lịch, chụp ảnh',
      visualTags: JSON.stringify(["yukata", "xanh", "lễ hội", "truyền thống"])
    },
    {
      id: 'p41',
      badge: '',
      category: 'clothing',
      description: 'Áo bà ba nâu mộc, mềm, phù hợp Tết, lễ và concept Việt Nam.',
      image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
      name: 'Áo bà ba Mộc Nâu',
      price: 890000,
      story: 'Một sắc nâu gần đất, nhắc đến sự giản dị và ấm áp của trang phục Việt.',
      subcategory: 'vietnam-traditional',
      styleUseCase: 'Tết, 30/4, chụp ảnh gia đình',
      visualTags: JSON.stringify(["nâu", "Việt Nam", "truyền thống", "mộc"])
    },
    {
      id: 'p42',
      badge: '',
      category: 'clothing',
      description: 'Mũ bucket be thêu sakura nhỏ, che nắng và làm mềm outfit.',
      image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=900&q=80',
      name: 'Mũ bucket Sakura Beige',
      price: 260000,
      story: 'Một phụ kiện nhẹ giúp set đồ đời thường có chất Nhật mà không quá cầu kỳ.',
      subcategory: 'fashion-accessories',
      styleUseCase: 'đi chơi, du lịch, 1/6',
      visualTags: JSON.stringify(["mũ", "be", "sakura", "phụ kiện"])
    },
    {
      id: 'p43',
      badge: '',
      category: 'home-items',
      description: 'Bình nước trong nhẹ, nắp chắc, hợp đi học, gym và du lịch.',
      image: 'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=900&q=80',
      name: 'Bình nước Fuji Clear',
      price: 220000,
      story: 'Thiết kế trong suốt như mặt hồ nhìn về Fuji, đơn giản và sạch.',
      subcategory: 'tableware',
      styleUseCase: 'đi học, đi làm, thể thao',
      visualTags: JSON.stringify(["bình nước", "đi học", "du lịch", "clear"])
    },
    {
      id: 'p44',
      badge: '',
      category: 'home-items',
      description: 'Sticker mèo may mắn cho laptop, sổ tay, điện thoại và quà nhỏ.',
      image: 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?auto=format&fit=crop&w=900&q=80',
      name: 'Set sticker Maneki Neko',
      price: 79000,
      story: 'Mỗi sticker là một lời chúc nhỏ: học tốt, may mắn, gặp điều vui.',
      subcategory: 'stationery',
      styleUseCase: '20/11, sinh nhật, quà học sinh',
      visualTags: JSON.stringify(["sticker", "mèo", "quà nhỏ", "học tập"])
    },
    {
      id: 'p45',
      badge: '',
      category: 'home-items',
      description: 'Móc khóa cổng torii đỏ, hợp treo balo, túi hoặc tặng bạn bè.',
      image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80',
      name: 'Móc khóa Torii Lucky',
      price: 99000,
      story: 'Torii là biểu tượng bước qua một không gian mới, món nhỏ cho khởi đầu tốt.',
      subcategory: 'collectibles',
      styleUseCase: 'quà tặng, balo, anime event',
      visualTags: JSON.stringify(["móc khóa", "torii", "đỏ", "quà"])
    },
    {
      id: 'p46',
      badge: '',
      category: 'tools',
      description: 'Bộ bút brush nhiều đầu, hợp ghi chú, vẽ line art và lettering.',
      image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=80',
      name: 'Bộ bút brush Sumi Ink',
      price: 180000,
      story: 'Đường bút lấy cảm hứng từ mực sumi, vừa học tập vừa sáng tạo.',
      subcategory: 'school-tools',
      styleUseCase: '20/11, học tập, handmade',
      visualTags: JSON.stringify(["bút", "sumi", "học tập", "vẽ"])
    },
    {
      id: 'p47',
      badge: '',
      category: 'tools',
      description: 'Pad chuột lớn họa tiết sóng Kanagawa, hợp góc học tập và gaming.',
      image: 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80',
      name: 'Pad chuột Wave Kanagawa',
      price: 260000,
      story: 'Con sóng lớn được đưa vào góc bàn để tạo năng lượng tập trung.',
      subcategory: 'gaming-tools',
      styleUseCase: 'gaming, học online, làm việc',
      visualTags: JSON.stringify(["gaming", "pad chuột", "sóng", "bàn học"])
    },
    {
      id: 'p48',
      badge: 'Limited',
      category: 'cards',
      description: 'Set thẻ nhân vật anime/idol limited, hợp sưu tầm và trưng bày.',
      image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=80',
      name: 'Anime Idol Limited Card Set',
      price: 310000,
      story: 'Mỗi lá thẻ giữ một khoảnh khắc nhân vật, phù hợp người thích kể chuyện bằng bộ sưu tập.',
      subcategory: 'anime-cards',
      styleUseCase: 'quà fan anime, trưng bày',
      visualTags: JSON.stringify(["anime", "idol", "limited", "sưu tầm"])
    },
    {
      id: 'p49',
      badge: 'Light',
      category: 'clothing',
      description: 'Áo khoác gió nhẹ, chống nắng nhẹ, hợp đi học và đi chơi.',
      image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80',
      name: 'Áo khoác gió Hinode Light',
      price: 640000,
      story: 'Hinode là bình minh, chiếc áo dành cho những buổi ra ngoài cần gọn và sáng.',
      subcategory: 'outerwear',
      styleUseCase: 'đi học, đi chơi, du lịch',
      visualTags: JSON.stringify(["áo khoác", "nhẹ", "daily", "unisex"])
    },
    {
      id: 'p50',
      badge: 'School',
      category: 'clothing',
      description: 'Chân váy xếp ly màu be hồng, phối đẹp cùng sơ mi kem hoặc cardigan.',
      image: 'https://images.unsplash.com/photo-1554412933-514a83d2f3c8?auto=format&fit=crop&w=900&q=80',
      name: 'Chân váy xếp ly Sakura School',
      price: 490000,
      story: 'Lấy cảm hứng đồng phục học đường Nhật, làm mềm lại để mặc hằng ngày.',
      subcategory: 'women-bottoms',
      styleUseCase: 'đi học, cafe, chụp ảnh',
      visualTags: JSON.stringify(["váy", "xếp ly", "nữ", "học đường"])
    },
    {
      id: 'p51',
      badge: 'Graphic',
      category: 'clothing',
      description: 'Áo thun graphic shiba, form rộng vừa, hợp quần cargo và sneaker.',
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
      name: 'Áo thun nam Shiba Graphic',
      price: 350000,
      story: 'Một chú shiba nhỏ khiến outfit streetwear bớt căng và gần gũi hơn.',
      subcategory: 'men-tops',
      styleUseCase: 'đi chơi, gaming event, du lịch',
      visualTags: JSON.stringify(["áo thun", "graphic", "shiba", "unisex"])
    },
    {
      id: 'p52',
      badge: '',
      category: 'clothing',
      description: 'Quần short nhẹ, hợp mùa nóng, đi biển, lễ hội và du lịch.',
      image: 'https://images.unsplash.com/photo-1506629905607-d405b7a30db9?auto=format&fit=crop&w=900&q=80',
      name: 'Quần short Kaze Summer',
      price: 420000,
      story: 'Kaze là gió, món đồ để outfit mùa hè thoáng và dễ di chuyển.',
      subcategory: 'men-bottoms',
      styleUseCase: '1/6, du lịch, đi chơi',
      visualTags: JSON.stringify(["short", "mùa hè", "du lịch", "thoải mái"])
    },
    {
      id: 'p53',
      badge: '',
      category: 'home-items',
      description: 'Kẹp tóc hoa pastel, hợp outfit nữ tính và làm quà nhỏ.',
      image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=80',
      name: 'Set kẹp tóc Hana Pastel',
      price: 95000,
      story: 'Một chi tiết nhỏ có thể khiến gương mặt sáng và outfit có điểm nhấn.',
      subcategory: 'collectibles',
      styleUseCase: '8/3, 20/10, sinh nhật',
      visualTags: JSON.stringify(["kẹp tóc", "pastel", "phụ kiện", "quà"])
    },
    {
      id: 'p54',
      badge: '',
      category: 'home-items',
      description: 'Tote canvas in núi Fuji, đựng laptop nhẹ, sách và đồ cá nhân.',
      image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=80',
      name: 'Túi tote Fuji Canvas',
      price: 260000,
      story: 'Một chiếc túi như poster nhỏ của chuyến đi, dễ dùng mỗi ngày.',
      subcategory: 'bags',
      styleUseCase: 'đi học, đi làm, quà tặng',
      visualTags: JSON.stringify(["tote", "canvas", "fuji", "đi học"])
    },
    {
      id: 'p55',
      badge: '',
      category: 'home-items',
      description: 'Ly giữ nhiệt màu kem, hợp đi học, đi làm và picnic.',
      image: 'https://images.unsplash.com/photo-1542556398-95fb5b9f9b2d?auto=format&fit=crop&w=900&q=80',
      name: 'Ly giữ nhiệt Hoshi Cream',
      price: 310000,
      story: 'Hoshi là ngôi sao nhỏ giữ đồ uống ấm như một thói quen tử tế.',
      subcategory: 'tableware',
      styleUseCase: 'đi học, văn phòng, du lịch',
      visualTags: JSON.stringify(["ly", "giữ nhiệt", "kem", "daily"])
    },
    {
      id: 'p56',
      badge: '',
      category: 'home-items',
      description: 'Bộ đũa gỗ đôi, hộp vải nhỏ, hợp làm quà gia đình.',
      image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80',
      name: 'Bộ đũa gỗ Kumo Pair',
      price: 145000,
      story: 'Một món đồ dùng nhỏ nhưng xuất hiện trong rất nhiều bữa cơm thân thuộc.',
      subcategory: 'tableware',
      styleUseCase: 'Tết, tân gia, quà gia đình',
      visualTags: JSON.stringify(["đũa", "gỗ", "gia đình", "quà"])
    },
    {
      id: 'p57',
      badge: '',
      category: 'tools',
      description: 'Dao rọc giấy mini cho handmade, scrapbook và mô hình giấy.',
      image: 'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?auto=format&fit=crop&w=900&q=80',
      name: 'Dao rọc giấy Kiri Craft',
      price: 120000,
      story: 'Kiri nghĩa là cắt, một dụng cụ gọn giúp ý tưởng thủ công chính xác hơn.',
      subcategory: 'craft-tools',
      styleUseCase: 'DIY, học tập, làm quà',
      visualTags: JSON.stringify(["craft", "dao", "handmade", "học tập"])
    },
    {
      id: 'p58',
      badge: '',
      category: 'tools',
      description: 'Sleeve trong bảo vệ thẻ Pokémon, Yu-Gi-Oh và card sưu tầm.',
      image: 'https://images.unsplash.com/photo-1602524814575-f9c1d06aa0b9?auto=format&fit=crop&w=900&q=80',
      name: 'Bộ sleeve Holo Clear 100 lá',
      price: 135000,
      story: 'Lá bài đẹp cần lớp áo trong để giữ lại cạnh, góc và ký ức khi mở pack.',
      subcategory: 'card-tools',
      styleUseCase: 'sưu tầm, chơi thẻ, quà fan card',
      visualTags: JSON.stringify(["sleeve", "card", "holo", "bảo vệ"])
    },
    {
      id: 'p59',
      badge: 'Gift',
      category: 'cards',
      description: 'Thẻ Eevee phong cách quà tặng, hợp sinh nhật và 1/6.',
      image: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?auto=format&fit=crop&w=900&q=80',
      name: 'Pokémon Eevee Gift Card',
      price: 320000,
      story: 'Eevee là biểu tượng của nhiều lựa chọn, phù hợp người đang tìm phong cách riêng.',
      subcategory: 'pokemon',
      styleUseCase: '1/6, sinh nhật, sưu tầm',
      visualTags: JSON.stringify(["pokemon", "eevee", "gift", "trẻ em"])
    },
    {
      id: 'p60',
      badge: 'Display',
      category: 'cards',
      description: 'Thẻ trưng bày chủ đề rồng xanh, hợp decor góc gaming.',
      image: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&w=900&q=80',
      name: 'Yu-Gi-Oh! Blue Eyes Display',
      price: 540000,
      story: 'Một biểu tượng sức mạnh cổ điển cho người thích thẻ bài và góc trưng bày.',
      subcategory: 'yugioh',
      styleUseCase: 'sưu tầm, decor, quà fan yugioh',
      visualTags: JSON.stringify(["yugioh", "blue eyes", "display", "gaming"])
    }
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (name, slug, price, original_price, stock, sold, category_id, category, subcategory, badge, story, image, description, style_use_case, visual_tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  products.forEach(p => {
    // Map string category to corresponding ID
    const catId = categoryMap[p.category] || 1;
    // Set realistic defaults for stock and sold numbers
    const stock = Math.floor(Math.random() * 150) + 20;
    const sold = Math.floor(Math.random() * 80) + 10;
    const origPrice = Math.round(p.price * 1.25 / 10000) * 10000;

    insertProd.run(
      p.name,
      p.id, // Store their Mongo short ID ("p1", "p2", etc.) in the unique slug column for easy cross-referencing!
      p.price,
      origPrice,
      stock,
      sold,
      catId,
      p.category,
      p.subcategory,
      p.badge || '',
      p.story,
      p.image,
      p.description,
      p.styleUseCase || '',
      p.visualTags || '[]'
    );
  });

  // Users
  const users = [
    { name: 'Nguyễn Văn An', email: 'an.nguyen@email.com', phone: '0912345678', address: '123 Lê Lợi, Q1, TP.HCM' },
    { name: 'Trần Thị Bình', email: 'binh.tran@email.com', phone: '0923456789', address: '456 Nguyễn Huệ, Q1, TP.HCM' },
    { name: 'Lê Minh Cường', email: 'cuong.le@email.com', phone: '0934567890', address: '789 Hai Bà Trưng, Q3, TP.HCM' },
    { name: 'Phạm Thị Dung', email: 'dung.pham@email.com', phone: '0945678901', address: '321 CMT8, Q10, TP.HCM' },
  ];
  const insertUser = db.prepare('INSERT INTO users (name, email, phone, address) VALUES (?, ?, ?, ?)');
  users.forEach(u => insertUser.run(u.name, u.email, u.phone, u.address));

  // Orders
  const statuses = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];
  const paymentMethods = ['cod', 'banking', 'momo', 'vnpay'];
  const insertOrder = db.prepare(`
    INSERT INTO orders (order_code, user_id, user_name, user_email, user_phone, address, items, subtotal, discount, shipping_fee, total, coupon_code, payment_method, payment_status, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (let i = 1; i <= 35; i++) {
    const u = users[(i - 1) % users.length];
    const userId = (i % users.length) + 1;
    const subtotal = Math.round((Math.random() * 5000000 + 500000) / 1000) * 1000;
    const discount = i % 5 === 0 ? Math.round(subtotal * 0.1) : 0;
    const shipping = 30000;
    const total = subtotal - discount + shipping;
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const items = JSON.stringify([{ name: 'Sản phẩm mẫu', price: subtotal, qty: 1 }]);
    insertOrder.run(
      `ORD${String(i).padStart(6, '0')}`, userId, u.name, u.email, u.phone, u.address,
      items, subtotal, discount, shipping, total,
      discount > 0 ? 'SALE10' : null,
      paymentMethods[i % 4],
      status === 'delivered' ? 'paid' : 'pending',
      status
    );
  }

  // Coupons
  const coupons = [
    { code: 'SALE10', name: 'Giảm 10%', type: 'percent', value: 10, min_order: 200000, max_discount: 100000, usage_limit: 100, used_count: 45, end_date: '2026-12-31' },
    { code: 'GIAM50K', name: 'Giảm 50.000đ', type: 'fixed', value: 50000, min_order: 300000, usage_limit: 200, used_count: 120, end_date: '2026-12-31' },
    { code: 'NEWUSER', name: 'Khách mới -20%', type: 'percent', value: 20, min_order: 100000, max_discount: 200000, usage_limit: 1000, used_count: 389, end_date: '2026-12-31' },
  ];
  const insertCoupon = db.prepare(`INSERT INTO coupons (code,name,type,value,min_order,max_discount,usage_limit,used_count,end_date,status)
    VALUES (?,?,?,?,?,?,?,?,?,?)`);
  coupons.forEach(c => insertCoupon.run(c.code, c.name, c.type, c.value, c.min_order, c.max_discount || null, c.usage_limit || null, c.used_count, c.end_date, c.status || 'active'));

  // Reviews
  const comments = ['Sản phẩm rất đẹp và vải sờ thích cực!', 'Đúng chất Nhật luôn, form rất sang.', 'Giao hàng nhanh, đóng gói cẩn thận 10 điểm.', 'Rất đáng tiền, 100% khuyên mua.'];
  const insertReview = db.prepare(`INSERT INTO reviews (product_id, user_id, user_name, user_email, rating, comment, status) VALUES (?,?,?,?,?,?,?)`);
  for (let i = 1; i <= 20; i++) {
    const u = users[(i - 1) % users.length];
    const prodId = (i % 30) + 1;
    const rating = Math.floor(Math.random() * 2) + 4; // 4 to 5 stars
    insertReview.run(prodId, (i % users.length) + 1, u.name, u.email, rating, comments[i % comments.length], 'published');
  }

  console.log('✅ Database seeded successfully with 60 products!');
}

module.exports = db;
