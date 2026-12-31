const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const {
  db,
  getAllSettings,
  setSetting,
  serializeProduct,
  safeJsonParse,
  slugify,
} = require('../db');
const { verifyPassword, hashPassword, createToken, requireAdmin } = require('../auth');

const router = express.Router();

// Configure local image uploads
const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.png').toLowerCase() || '.png';
    const safeBase = slugify(path.basename(file.originalname || 'img', ext)) || 'img';
    cb(null, `${safeBase}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// Admin login
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const admin = db.prepare('SELECT * FROM admins WHERE LOWER(email) = LOWER(?)').get(String(email).trim());
  if (!admin || !verifyPassword(String(password), admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = createToken({ adminId: admin.id, email: admin.email, name: admin.name });
  res.json({
    token,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
});

// All routes below require admin auth
router.use(requireAdmin);

router.get('/me', (req, res) => {
  const admin = db.prepare('SELECT id, email, name, created_at FROM admins WHERE id = ?').get(req.admin.adminId);
  if (!admin) return res.status(401).json({ error: 'Admin account not found' });
  res.json({ admin });
});

router.post('/change-password', (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.adminId);
  if (!admin || !verifyPassword(String(currentPassword), admin.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(String(newPassword)), admin.id);
  res.json({ ok: true });
});

// Image upload endpoint
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file uploaded.' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// Dashboard KPIs & overview
router.get('/dashboard', (req, res) => {
  const revenueRow = db
    .prepare("SELECT COALESCE(SUM(total), 0) as revenue, COUNT(*) as total_orders FROM orders WHERE status != 'Cancelled'")
    .get();
  const pendingOrders = db
    .prepare("SELECT COUNT(*) as count FROM orders WHERE status IN ('Placed', 'Confirmed', 'Packed')")
    .get().count;
  const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  const activeProducts = db.prepare('SELECT COUNT(*) as count FROM products WHERE is_active = 1').get().count;
  const totalCategories = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
  const openTickets = db.prepare("SELECT COUNT(*) as count FROM support_tickets WHERE status = 'Open'").get().count;
  const totalReviews = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;

  const statusBreakdown = db
    .prepare('SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as amount FROM orders GROUP BY status')
    .all();

  const categoryBreakdown = db
    .prepare(
      `SELECT c.name, c.slug, COUNT(p.id) as product_count
       FROM categories c LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id ORDER BY product_count DESC`
    )
    .all();

  const recentOrders = db
    .prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 8')
    .all()
    .map((o) => ({
      ...o,
      address: safeJsonParse(o.address_json, {}),
      items: safeJsonParse(o.items_json, []),
    }));

  const lowStockProducts = db
    .prepare('SELECT id, title, slug, stock, price, image, category_slug FROM products WHERE stock <= 45 ORDER BY stock ASC LIMIT 6')
    .all();

  res.json({
    stats: {
      revenue: Math.round(revenueRow.revenue * 100) / 100,
      totalOrders: revenueRow.total_orders,
      pendingOrders,
      totalProducts,
      activeProducts,
      totalCategories,
      openTickets,
      totalReviews,
    },
    statusBreakdown,
    categoryBreakdown,
    recentOrders,
    lowStockProducts,
  });
});

// === PRODUCTS CRUD ===
router.get('/products', (req, res) => {
  const { q, category } = req.query;
  const conditions = ['1=1'];
  const params = [];
  if (category && category !== 'all') {
    conditions.push('category_slug = ?');
    params.push(String(category));
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push('(title LIKE ? OR slug LIKE ?)');
    params.push(like, like);
  }
  const rows = db.prepare(`SELECT * FROM products WHERE ${conditions.join(' AND ')} ORDER BY id DESC`).all(...params);
  res.json({ products: rows.map(serializeProduct) });
});

router.post('/products', (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.category_slug || b.price === undefined) {
    return res.status(400).json({ error: 'Title, category, and price are required.' });
  }
  const price = Math.max(1, Number(b.price));
  const mrp = Math.max(price, Number(b.mrp || price));
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const baseSlug = slugify(b.slug || b.title) || `product-${Date.now()}`;
  const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
  const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  const image = String(b.image || '/images/jacket-biker-black.jpg').trim();
  const images = Array.isArray(b.images) && b.images.length > 0 ? b.images : [image];

  const result = db
    .prepare(
      `INSERT INTO products (
        title, slug, category_slug, home_section, price, mrp, discount_pct,
        special_offer_text, urgency_text, rating, review_count, stock,
        image, images, description, highlights, sizes, colors, trouser_sizes,
        seller_name, is_trusted, is_featured, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(b.title).trim(),
      finalSlug,
      String(b.category_slug).trim(),
      String(b.home_section || '').trim(),
      price,
      mrp,
      discountPct,
      String(b.special_offer_text || `₹${Math.round(price * 0.88)} with 2 Special Offers`),
      String(b.urgency_text || `₹${Math.max(30, Math.round(price * 0.12))} off | Order NOW`),
      Number(b.rating || 4.3),
      Number(b.review_count || 25),
      Number(b.stock ?? 50),
      image,
      JSON.stringify(images),
      String(b.description || ''),
      JSON.stringify(Array.isArray(b.highlights) ? b.highlights : []),
      JSON.stringify(Array.isArray(b.sizes) ? b.sizes : ['S', 'M', 'L', 'XL']),
      JSON.stringify(Array.isArray(b.colors) ? b.colors : ['Default']),
      JSON.stringify(Array.isArray(b.trouser_sizes) ? b.trouser_sizes : []),
      String(b.seller_name || 'ShopBazaar Official'),
      b.is_trusted === false ? 0 : 1,
      b.is_featured ? 1 : 0,
      b.is_active === false ? 0 : 1
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ product: serializeProduct(created) });
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const b = req.body || {};
  const price = Math.max(1, Number(b.price ?? existing.price));
  const mrp = Math.max(price, Number(b.mrp ?? existing.mrp));
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const image = b.image !== undefined ? String(b.image).trim() : existing.image;
  const images = Array.isArray(b.images) ? b.images : safeJsonParse(existing.images, [image]);
  if (image && !images.includes(image)) images.unshift(image);

  db.prepare(
    `UPDATE products SET
      title = ?, category_slug = ?, home_section = ?, price = ?, mrp = ?, discount_pct = ?,
      special_offer_text = ?, urgency_text = ?, rating = ?, review_count = ?, stock = ?,
      image = ?, images = ?, description = ?, highlights = ?, sizes = ?, colors = ?, trouser_sizes = ?,
      seller_name = ?, is_trusted = ?, is_featured = ?, is_active = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.category_slug !== undefined ? String(b.category_slug).trim() : existing.category_slug,
    b.home_section !== undefined ? String(b.home_section).trim() : existing.home_section,
    price,
    mrp,
    discountPct,
    b.special_offer_text !== undefined ? String(b.special_offer_text) : existing.special_offer_text,
    b.urgency_text !== undefined ? String(b.urgency_text) : existing.urgency_text,
    Number(b.rating ?? existing.rating),
    Number(b.review_count ?? existing.review_count),
    Number(b.stock ?? existing.stock),
    image,
    JSON.stringify(images),
    b.description !== undefined ? String(b.description) : existing.description,
    JSON.stringify(Array.isArray(b.highlights) ? b.highlights : safeJsonParse(existing.highlights, [])),
    JSON.stringify(Array.isArray(b.sizes) ? b.sizes : safeJsonParse(existing.sizes, [])),
    JSON.stringify(Array.isArray(b.colors) ? b.colors : safeJsonParse(existing.colors, [])),
    JSON.stringify(Array.isArray(b.trouser_sizes) ? b.trouser_sizes : safeJsonParse(existing.trouser_sizes, [])),
    b.seller_name !== undefined ? String(b.seller_name) : existing.seller_name,
    b.is_trusted !== undefined ? (b.is_trusted ? 1 : 0) : existing.is_trusted,
    b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : existing.is_featured,
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ product: serializeProduct(updated) });
});

router.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Bulk import products with validation, duplicate detection & dry-run preview (no overwrites/deletes)
router.post('/products/bulk', (req, res) => {
  const items = Array.isArray(req.body?.products)
    ? req.body.products
    : Array.isArray(req.body)
      ? req.body
      : [];
  const dryRun = Boolean(req.body?.dry_run);

  if (items.length === 0) {
    return res.status(400).json({ error: 'Provide a non-empty "products" array.' });
  }

  // Load valid category slugs & existing product titles/slugs to preserve existing data
  const validCategories = new Set(
    db.prepare('SELECT slug FROM categories').all().map((c) => c.slug)
  );
  const existingRows = db.prepare('SELECT id, title, slug FROM products').all();
  const existingTitles = new Set(existingRows.map((r) => String(r.title || '').trim().toLowerCase()));
  const existingSlugs = new Set(existingRows.map((r) => String(r.slug || '').trim().toLowerCase()));

  const batchTitles = new Set();
  const batchSlugs = new Set();
  const validItems = [];
  const duplicates = [];
  const invalid = [];

  const isValidImageRef = (val) =>
    typeof val === 'string' && /^(https?:\/\/|\/)/i.test(val.trim());

  const extractSlugFromUrl = (urlStr) => {
    if (!urlStr || typeof urlStr !== 'string') return '';
    try {
      const cleaned = urlStr.split('?')[0].split('#')[0].replace(/\/+$/, '');
      const last = cleaned.split('/').pop() || '';
      return slugify(last);
    } catch {
      return '';
    }
  };

  items.forEach((raw, idx) => {
    const rowNum = idx + 1;
    const errors = [];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      invalid.push({ index: rowNum, title: '', errors: ['Entry must be a JSON object.'] });
      return;
    }

    // Accept primary schema keys + common aliases without changing DB structure
    const title = String(raw.title ?? raw.name ?? '').trim();
    const categorySlug = String(raw.category_slug ?? raw.category ?? '').trim();
    const rawPrice = raw.price ?? raw.price_inr_detected;
    const price = Number(rawPrice);
    const hasMrp = raw.mrp !== undefined || raw.original_price !== undefined;
    const mrp = hasMrp ? Number(raw.mrp ?? raw.original_price) : price;
    const rating = raw.rating !== undefined && raw.rating !== '' ? Number(raw.rating) : 4.3;
    const reviewCount = raw.review_count !== undefined && raw.review_count !== '' ? Number(raw.review_count) : 120;
    const stock = raw.stock !== undefined && raw.stock !== '' ? Number(raw.stock) : 50;

    const rawImages = Array.isArray(raw.images)
      ? raw.images
      : Array.isArray(raw.image_urls)
        ? raw.image_urls
        : [];
    const gallery = rawImages.map((u) => String(u || '').trim()).filter(isValidImageRef);
    const primaryImage = String(raw.image ?? raw.image_url ?? gallery[0] ?? '').trim();
    const finalGallery = gallery.length > 0 ? (gallery.includes(primaryImage) ? gallery : [primaryImage, ...gallery]) : (primaryImage ? [primaryImage] : []);

    const requestedSlug = slugify(raw.slug || extractSlugFromUrl(raw.product_url) || title);

    if (title.length < 2) errors.push('Missing or too-short "title" (min 2 chars).');
    if (!categorySlug) {
      errors.push('Missing "category_slug".');
    } else if (validCategories.size > 0 && !validCategories.has(categorySlug)) {
      errors.push(`Unknown category_slug "${categorySlug}". Valid: ${Array.from(validCategories).join(', ')}`);
    }
    if (!Number.isFinite(price) || price <= 0) {
      errors.push('Invalid "price" (must be a positive number).');
    }
    if (!Number.isFinite(mrp) || mrp < price) {
      errors.push('Invalid "mrp" / "original_price" (must be >= price).');
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      errors.push('Invalid "rating" (must be between 1 and 5).');
    }
    if (!Number.isFinite(stock) || stock < 0) {
      errors.push('Invalid "stock" (must be >= 0).');
    }
    if (!isValidImageRef(primaryImage)) {
      errors.push('Missing or invalid "image" (must start with "/", "http://", or "https://").');
    }

    if (errors.length > 0) {
      invalid.push({ index: rowNum, title: title || '(untitled)', errors });
      return;
    }

    // Duplicate detection against existing SQLite products and within the incoming batch
    const titleKey = title.toLowerCase();
    const slugKey = requestedSlug.toLowerCase();
    if (existingTitles.has(titleKey) || (slugKey && existingSlugs.has(slugKey))) {
      duplicates.push({
        index: rowNum,
        title,
        slug: requestedSlug,
        reason: existingTitles.has(titleKey)
          ? 'Already exists in database (matching title)'
          : 'Already exists in database (matching slug)',
      });
      return;
    }
    if (batchTitles.has(titleKey) || (slugKey && batchSlugs.has(slugKey))) {
      duplicates.push({
        index: rowNum,
        title,
        slug: requestedSlug,
        reason: 'Duplicate entry inside the uploaded JSON batch',
      });
      return;
    }

    batchTitles.add(titleKey);
    if (slugKey) batchSlugs.add(slugKey);

    const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
    validItems.push({
      title,
      slug: requestedSlug || `product-${Date.now()}-${rowNum}`,
      category_slug: categorySlug,
      home_section: String(raw.home_section || '').trim(),
      price,
      mrp,
      discount_pct: discountPct,
      special_offer_text: String(raw.special_offer_text || `₹${Math.round(price * 0.88)} with 2 Special Offers`),
      urgency_text: String(raw.urgency_text || `₹${Math.max(30, Math.round(price * 0.12))} off | Order NOW`),
      rating: Math.round(rating * 10) / 10,
      review_count: Math.max(0, Math.round(reviewCount)),
      stock: Math.round(stock),
      image: primaryImage,
      images: finalGallery,
      description: String(raw.description || '').trim(),
      highlights: Array.isArray(raw.highlights) ? raw.highlights.map((h) => String(h).trim()).filter(Boolean) : [],
      sizes: Array.isArray(raw.sizes) && raw.sizes.length ? raw.sizes.map(String) : ['S', 'M', 'L', 'XL'],
      colors: Array.isArray(raw.colors) && raw.colors.length ? raw.colors.map(String) : ['Default'],
      trouser_sizes: Array.isArray(raw.trouser_sizes) ? raw.trouser_sizes.map(String) : [],
      seller_name: String(raw.seller_name || 'ShopBazaar Official').trim(),
      is_trusted: raw.is_trusted === false ? 0 : 1,
      is_featured: raw.is_featured ? 1 : 0,
      is_active: raw.is_active === false ? 0 : 1,
    });
  });

  if (dryRun) {
    return res.json({
      dry_run: true,
      total: items.length,
      valid_count: validItems.length,
      created: 0,
      skipped_duplicates: duplicates.length,
      invalid_count: invalid.length,
      duplicates,
      invalid,
      ready_preview: validItems.slice(0, 20).map((v) => ({
        title: v.title,
        slug: v.slug,
        category_slug: v.category_slug,
        price: v.price,
        mrp: v.mrp,
      })),
    });
  }

  const insert = db.prepare(`
    INSERT INTO products (
      title, slug, category_slug, home_section, price, mrp, discount_pct,
      special_offer_text, urgency_text, rating, review_count, stock,
      image, images, description, highlights, sizes, colors, trouser_sizes,
      seller_name, is_trusted, is_featured, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const createdProducts = [];
  if (validItems.length > 0) {
    db.exec('BEGIN TRANSACTION;');
    try {
      for (const v of validItems) {
        const result = insert.run(
          v.title,
          v.slug,
          v.category_slug,
          v.home_section,
          v.price,
          v.mrp,
          v.discount_pct,
          v.special_offer_text,
          v.urgency_text,
          v.rating,
          v.review_count,
          v.stock,
          v.image,
          JSON.stringify(v.images),
          v.description,
          JSON.stringify(v.highlights),
          JSON.stringify(v.sizes),
          JSON.stringify(v.colors),
          JSON.stringify(v.trouser_sizes),
          v.seller_name,
          v.is_trusted,
          v.is_featured,
          v.is_active
        );
        createdProducts.push({
          id: Number(result.lastInsertRowid),
          title: v.title,
          slug: v.slug,
          product_url: `/product/${v.slug}`,
        });
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      return res.status(400).json({ error: 'Bulk import failed: ' + err.message });
    }
  }

  res.status(201).json({
    dry_run: false,
    total: items.length,
    created: createdProducts.length,
    skipped_duplicates: duplicates.length,
    invalid_count: invalid.length,
    duplicates,
    invalid,
    created_products: createdProducts,
  });
});

// === CATEGORIES CRUD ===
router.get('/categories', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug) as product_count
       FROM categories c ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();
  res.json({ categories: rows });
});

router.post('/categories', (req, res) => {
  const { name, slug, icon, banner_subtitle, sort_order, is_active } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  const finalSlug = slugify(slug || name);
  try {
    const result = db
      .prepare(
        'INSERT INTO categories (name, slug, icon, banner_subtitle, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        String(name).trim(),
        finalSlug,
        String(icon || '/images/jacket-biker-black.jpg').trim(),
        String(banner_subtitle || 'Free Delivery').trim(),
        Number(sort_order || 99),
        is_active === false ? 0 : 1
      );
    const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ category: created });
  } catch (err) {
    res.status(400).json({ error: 'Category slug already exists.' });
  }
});

router.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  const b = req.body || {};
  db.prepare(
    'UPDATE categories SET name = ?, icon = ?, banner_subtitle = ?, sort_order = ?, is_active = ? WHERE id = ?'
  ).run(
    b.name !== undefined ? String(b.name).trim() : existing.name,
    b.icon !== undefined ? String(b.icon).trim() : existing.icon,
    b.banner_subtitle !== undefined ? String(b.banner_subtitle).trim() : existing.banner_subtitle,
    Number(b.sort_order ?? existing.sort_order),
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    id
  );
  const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.json({ category: updated });
});

router.delete('/categories/:id', (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// === ORDERS MANAGEMENT ===
router.get('/orders', (req, res) => {
  const { status, q } = req.query;
  const conditions = ['1=1'];
  const params = [];
  if (status && status !== 'all') {
    conditions.push('status = ?');
    params.push(String(status));
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push('(order_code LIKE ? OR customer_name LIKE ? OR phone LIKE ?)');
    params.push(like, like, like);
  }
  const rows = db.prepare(`SELECT * FROM orders WHERE ${conditions.join(' AND ')} ORDER BY id DESC`).all(...params);
  res.json({
    orders: rows.map((o) => ({
      ...o,
      address: safeJsonParse(o.address_json, {}),
      items: safeJsonParse(o.items_json, []),
    })),
  });
});

router.put('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });
  const { status, payment_status, notes } = req.body || {};
  db.prepare("UPDATE orders SET status = ?, payment_status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?").run(
    status || existing.status,
    payment_status || existing.payment_status,
    notes !== undefined ? String(notes) : existing.notes,
    id
  );
  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  res.json({
    order: {
      ...updated,
      address: safeJsonParse(updated.address_json, {}),
      items: safeJsonParse(updated.items_json, []),
    },
  });
});

router.delete('/orders/:id', (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// === BANNERS CRUD ===
router.get('/banners', (_req, res) => {
  res.json({ banners: db.prepare('SELECT * FROM banners ORDER BY sort_order ASC, id ASC').all() });
});

router.post('/banners', (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.image) return res.status(400).json({ error: 'Banner title and image are required.' });
  const result = db
    .prepare('INSERT INTO banners (title, subtitle, cta_text, target_url, image, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      String(b.title).trim(),
      String(b.subtitle || '').trim(),
      String(b.cta_text || 'SHOP NOW').trim(),
      String(b.target_url || '#jackets').trim(),
      String(b.image).trim(),
      Number(b.sort_order || 1),
      b.is_active === false ? 0 : 1
    );
  res.status(201).json({ banner: db.prepare('SELECT * FROM banners WHERE id = ?').get(Number(result.lastInsertRowid)) });
});

router.put('/banners/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Banner not found' });
  const b = req.body || {};
  db.prepare('UPDATE banners SET title=?, subtitle=?, cta_text=?, target_url=?, image=?, sort_order=?, is_active=? WHERE id=?').run(
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.subtitle !== undefined ? String(b.subtitle).trim() : existing.subtitle,
    b.cta_text !== undefined ? String(b.cta_text).trim() : existing.cta_text,
    b.target_url !== undefined ? String(b.target_url).trim() : existing.target_url,
    b.image !== undefined ? String(b.image).trim() : existing.image,
    Number(b.sort_order ?? existing.sort_order),
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    id
  );
  res.json({ banner: db.prepare('SELECT * FROM banners WHERE id = ?').get(id) });
});

router.delete('/banners/:id', (req, res) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// === COUPONS CRUD ===
router.get('/coupons', (_req, res) => {
  res.json({ coupons: db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() });
});

router.post('/coupons', (req, res) => {
  const b = req.body || {};
  if (!b.code || b.value === undefined) return res.status(400).json({ error: 'Code and value are required.' });
  try {
    const result = db
      .prepare('INSERT INTO coupons (code, type, value, min_order, max_discount, is_active) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        String(b.code).trim().toUpperCase(),
        b.type === 'flat' ? 'flat' : 'percent',
        Number(b.value),
        Number(b.min_order || 0),
        Number(b.max_discount || 0),
        b.is_active === false ? 0 : 1
      );
    res.status(201).json({ coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(result.lastInsertRowid)) });
  } catch {
    res.status(400).json({ error: 'Coupon code already exists.' });
  }
});

router.put('/coupons/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Coupon not found' });
  const b = req.body || {};
  db.prepare('UPDATE coupons SET code=?, type=?, value=?, min_order=?, max_discount=?, is_active=? WHERE id=?').run(
    b.code ? String(b.code).trim().toUpperCase() : existing.code,
    b.type || existing.type,
    Number(b.value ?? existing.value),
    Number(b.min_order ?? existing.min_order),
    Number(b.max_discount ?? existing.max_discount),
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    id
  );
  res.json({ coupon: db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) });
});

router.delete('/coupons/:id', (req, res) => {
  db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// === REVIEWS & SUPPORT TICKETS ===
router.get('/reviews', (req, res) => {
  const { product_id } = req.query;
  const conditions = ['1=1'];
  const params = [];
  if (product_id && product_id !== 'all') {
    conditions.push('r.product_id = ?');
    params.push(Number(product_id));
  }
  const rows = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.slug as product_slug, p.image as product_image
       FROM reviews r JOIN products p ON p.id = r.product_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY r.id DESC LIMIT 250`
    )
    .all(...params)
    .map((r) => ({ ...r, photos: safeJsonParse(r.photos, []) }));
  res.json({ reviews: rows });
});

router.post('/reviews', (req, res) => {
  const { product_id, author_name, rating, title, body, photos, helpful_yes, is_approved } = req.body || {};
  if (!product_id || !author_name || !title || !body) {
    return res.status(400).json({ error: 'Product, reviewer name, headline, and review text are required.' });
  }
  const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(Number(product_id));
  if (!prod) return res.status(404).json({ error: 'Selected product not found.' });

  const clampedRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const cleanPhotos = Array.isArray(photos) ? photos.map((u) => String(u).trim()).filter(Boolean) : [];
  const result = db
    .prepare(
      `INSERT INTO reviews (product_id, author_name, rating, title, body, photos, helpful_yes, is_approved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(product_id),
      String(author_name).trim(),
      clampedRating,
      String(title).trim(),
      String(body).trim(),
      JSON.stringify(cleanPhotos),
      Math.max(0, Number(helpful_yes) || 0),
      is_approved === false ? 0 : 1
    );

  db.prepare('UPDATE products SET review_count = review_count + 1 WHERE id = ?').run(Number(product_id));
  const created = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.slug as product_slug, p.image as product_image
       FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.id = ?`
    )
    .get(Number(result.lastInsertRowid));
  res.status(201).json({ review: { ...created, photos: safeJsonParse(created.photos, []) } });
});

router.put('/reviews/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Review not found' });

  const b = req.body || {};
  const clampedRating = Math.min(5, Math.max(1, Number(b.rating ?? existing.rating)));
  const cleanPhotos = Array.isArray(b.photos)
    ? b.photos.map((u) => String(u).trim()).filter(Boolean)
    : safeJsonParse(existing.photos, []);

  db.prepare(
    `UPDATE reviews SET
      product_id = ?, author_name = ?, rating = ?, title = ?, body = ?, photos = ?, helpful_yes = ?, is_approved = ?
     WHERE id = ?`
  ).run(
    Number(b.product_id ?? existing.product_id),
    b.author_name !== undefined ? String(b.author_name).trim() : existing.author_name,
    clampedRating,
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.body !== undefined ? String(b.body).trim() : existing.body,
    JSON.stringify(cleanPhotos),
    Math.max(0, Number(b.helpful_yes ?? existing.helpful_yes)),
    b.is_approved !== undefined ? (b.is_approved ? 1 : 0) : existing.is_approved,
    id
  );

  const updated = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.slug as product_slug, p.image as product_image
       FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.id = ?`
    )
    .get(id);
  res.json({ review: { ...updated, photos: safeJsonParse(updated.photos, []) } });
});

router.delete('/reviews/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT product_id FROM reviews WHERE id = ?').get(id);
  db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  if (existing) {
    db.prepare('UPDATE products SET review_count = MAX(0, review_count - 1) WHERE id = ?').run(existing.product_id);
  }
  res.json({ ok: true });
});

router.get('/tickets', (_req, res) => {
  res.json({ tickets: db.prepare('SELECT * FROM support_tickets ORDER BY id DESC').all() });
});

router.put('/tickets/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Ticket not found' });
  const { status, admin_reply } = req.body || {};
  db.prepare('UPDATE support_tickets SET status = ?, admin_reply = ? WHERE id = ?').run(
    status || existing.status,
    admin_reply !== undefined ? String(admin_reply) : existing.admin_reply,
    id
  );
  res.json({ ticket: db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id) });
});

// === SETTINGS ===
router.get('/settings', (_req, res) => {
  res.json({ settings: getAllSettings() });
});

router.put('/settings', (req, res) => {
  const updates = req.body || {};
  for (const [k, v] of Object.entries(updates)) {
    if (v !== undefined && v !== null) setSetting(k, v);
  }
  res.json({ settings: getAllSettings() });
});

module.exports = router;
