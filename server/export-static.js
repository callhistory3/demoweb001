const fs = require('node:fs');
const path = require('node:path');
const { db, serializeProduct, getAllSettings, safeJsonParse } = require('./db');
const { seedDatabase } = require('./seed');

seedDatabase(false);

const settings = getAllSettings();
const categories = db
  .prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
  .all();
const banners = db
  .prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
  .all();
const products = db
  .prepare('SELECT * FROM products WHERE is_active = 1 ORDER BY id ASC')
  .all()
  .map(serializeProduct);
const coupons = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
const reviews = db
  .prepare('SELECT * FROM reviews ORDER BY id DESC')
  .all()
  .map((r) => ({ ...r, photos: safeJsonParse(r.photos, []) }));

const payload = {
  settings,
  categories,
  banners,
  products,
  coupons,
  reviews,
};

const outPath = path.join(__dirname, '..', 'client', 'public', 'static-catalog.json');
fs.writeFileSync(outPath, JSON.stringify(payload), 'utf8');
console.log(`Exported static catalog (${products.length} products, ${categories.length} categories) to ${outPath}`);
