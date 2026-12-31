const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'store.sqlite');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      icon TEXT NOT NULL,
      banner_subtitle TEXT DEFAULT 'Free Delivery',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category_slug TEXT NOT NULL,
      home_section TEXT DEFAULT '',
      price REAL NOT NULL,
      mrp REAL NOT NULL,
      discount_pct INTEGER DEFAULT 0,
      special_offer_text TEXT DEFAULT '',
      urgency_text TEXT DEFAULT '',
      rating REAL DEFAULT 4.2,
      review_count INTEGER DEFAULT 120,
      stock INTEGER DEFAULT 50,
      image TEXT NOT NULL,
      images TEXT DEFAULT '[]',
      description TEXT DEFAULT '',
      highlights TEXT DEFAULT '[]',
      sizes TEXT DEFAULT '[]',
      colors TEXT DEFAULT '[]',
      trouser_sizes TEXT DEFAULT '[]',
      seller_name TEXT DEFAULT 'ShopBazaar Official',
      is_trusted INTEGER DEFAULT 1,
      is_featured INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      cta_text TEXT DEFAULT 'SHOP NOW',
      target_url TEXT DEFAULT '#jackets',
      image TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      photos TEXT DEFAULT '[]',
      helpful_yes INTEGER DEFAULT 0,
      helpful_no INTEGER DEFAULT 0,
      is_approved INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL DEFAULT 'percent',
      value REAL NOT NULL,
      min_order REAL DEFAULT 0,
      max_discount REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      address_json TEXT NOT NULL,
      items_json TEXT NOT NULL,
      delivery_option TEXT NOT NULL DEFAULT 'standard',
      shipping_fee REAL NOT NULL DEFAULT 0,
      subtotal REAL NOT NULL,
      combo_discount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT DEFAULT '',
      coupon_discount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'gpay',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      utr_number TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Placed',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT NOT NULL,
      order_code TEXT DEFAULT '',
      category TEXT DEFAULT 'General',
      message TEXT NOT NULL,
      status TEXT DEFAULT 'Open',
      admin_reply TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_slug);
    CREATE INDEX IF NOT EXISTS idx_products_section ON products(home_section);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
    CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
  `);

  // Safe migrations for existing SQLite databases
  try {
    db.exec("ALTER TABLE orders ADD COLUMN utr_number TEXT DEFAULT '';");
  } catch {
    // Column already exists
  }
  try {
    db.exec("ALTER TABLE reviews ADD COLUMN photos TEXT DEFAULT '[]';");
  } catch {
    // Column already exists
  }
}

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function setSetting(key, value) {
  db.prepare(
    'INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value));
}

function safeJsonParse(str, fallback = []) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function serializeProduct(row) {
  if (!row) return null;
  return {
    ...row,
    images: safeJsonParse(row.images, [row.image]),
    highlights: safeJsonParse(row.highlights, []),
    sizes: safeJsonParse(row.sizes, []),
    colors: safeJsonParse(row.colors, []),
    trouser_sizes: safeJsonParse(row.trouser_sizes, []),
    is_trusted: Boolean(row.is_trusted),
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active),
  };
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

initSchema();

module.exports = {
  db,
  DB_PATH,
  initSchema,
  getAllSettings,
  setSetting,
  safeJsonParse,
  serializeProduct,
  slugify,
};
