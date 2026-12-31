const express = require('express');
const { db, getAllSettings, serializeProduct, safeJsonParse } = require('../db');

const router = express.Router();

// Storefront settings, banners, categories & home sections in one bootstrap endpoint
router.get('/bootstrap', (req, res) => {
  const settings = getAllSettings();
  const categories = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug AND p.is_active = 1) as product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();
  const banners = db
    .prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
    .all();

  res.json({ settings, categories, banners });
});

// Public products listing (supports category, section, search q, sort, featured)
router.get('/products', (req, res) => {
  const { category, section, q, sort, featured, limit } = req.query;
  const conditions = ['is_active = 1'];
  const params = [];

  if (category && category !== 'all') {
    conditions.push('category_slug = ?');
    params.push(String(category));
  }
  if (section) {
    conditions.push('home_section = ?');
    params.push(String(section));
  }
  if (featured === '1' || featured === 'true') {
    conditions.push('is_featured = 1');
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push('(title LIKE ? OR description LIKE ? OR category_slug LIKE ?)');
    params.push(like, like, like);
  }

  let orderBy = 'id ASC';
  if (sort === 'price_asc') orderBy = 'price ASC';
  else if (sort === 'price_desc') orderBy = 'price DESC';
  else if (sort === 'rating') orderBy = 'rating DESC, review_count DESC';
  else if (sort === 'discount') orderBy = 'discount_pct DESC';
  else if (sort === 'newest') orderBy = 'id DESC';

  const limitClause = limit && Number(limit) > 0 ? `LIMIT ${Math.min(200, Number(limit))}` : '';
  const rows = db
    .prepare(`SELECT * FROM products WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy} ${limitClause}`)
    .all(...params);

  res.json({
    products: rows.map(serializeProduct),
    total: rows.length,
  });
});

// Single product detail + reviews + related products
router.get('/products/:slug', (req, res) => {
  const slugOrId = req.params.slug;
  let row = db.prepare('SELECT * FROM products WHERE slug = ? AND is_active = 1').get(slugOrId);
  if (!row && /^\d+$/.test(slugOrId)) {
    row = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(Number(slugOrId));
  }
  if (!row) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const product = serializeProduct(row);
  const reviews = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY id DESC')
    .all(product.id)
    .map((r) => ({ ...r, photos: safeJsonParse(r.photos, []) }));
  const related = db
    .prepare('SELECT * FROM products WHERE category_slug = ? AND id != ? AND is_active = 1 ORDER BY rating DESC LIMIT 8')
    .all(product.category_slug, product.id)
    .map(serializeProduct);
  const category = db.prepare('SELECT * FROM categories WHERE slug = ?').get(product.category_slug);

  res.json({ product, category, reviews, related });
});

// Submit a review
router.post('/products/:id/reviews', (req, res) => {
  const productId = Number(req.params.id);
  const { author_name, rating, title, body } = req.body || {};
  if (!author_name || !title || !body || !rating) {
    return res.status(400).json({ error: 'Please fill in your name, rating, headline, and review.' });
  }
  const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!prod) return res.status(404).json({ error: 'Product not found' });

  const clampedRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const result = db
    .prepare('INSERT INTO reviews (product_id, author_name, rating, title, body) VALUES (?, ?, ?, ?, ?)')
    .run(productId, String(author_name).trim(), clampedRating, String(title).trim(), String(body).trim());

  db.prepare('UPDATE products SET review_count = review_count + 1 WHERE id = ?').run(productId);
  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ review: { ...created, photos: safeJsonParse(created.photos, []) } });
});

// Helpful vote on review
router.post('/reviews/:id/vote', (req, res) => {
  const id = Number(req.params.id);
  const helpful = req.body?.helpful !== false;
  const col = helpful ? 'helpful_yes' : 'helpful_no';
  db.prepare(`UPDATE reviews SET ${col} = ${col} + 1 WHERE id = ?`).run(id);
  const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
  if (!updated) return res.status(404).json({ error: 'Review not found' });
  res.json({ review: { ...updated, photos: safeJsonParse(updated.photos, []) } });
});

// Validate coupon code
router.post('/coupons/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal || 0);
  if (!code) return res.status(400).json({ error: 'Enter a coupon code.' });

  const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1').get(code);
  if (!coupon) return res.status(404).json({ error: 'Invalid or expired coupon code.' });
  if (subtotal < coupon.min_order) {
    return res.status(400).json({ error: `Minimum order of ₹${coupon.min_order} required for ${coupon.code}.` });
  }

  let discount = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.max_discount > 0) discount = Math.min(discount, coupon.max_discount);
  discount = Math.round(Math.min(discount, subtotal) * 100) / 100;

  res.json({
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discount,
    },
  });
});

// Place a new order
router.post('/orders', (req, res) => {
  const { items, address, deliveryOption, couponCode, paymentMethod, email } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }
  if (!address || !address.fullName || !address.phone || !address.pincode || !address.city) {
    return res.status(400).json({ error: 'Please provide a complete delivery address.' });
  }

  const settings = getAllSettings();
  const expressFee = Number(settings.express_shipping_fee || 49);
  const comboPct = Number(settings.combo_discount_pct || 10);

  let subtotal = 0;
  let totalQty = 0;
  const validatedItems = [];

  for (const item of items) {
    const prod = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(Number(item.productId));
    if (!prod) continue;
    const qty = Math.max(1, Math.min(20, Number(item.qty) || 1));
    subtotal += prod.price * qty;
    totalQty += qty;
    validatedItems.push({
      productId: prod.id,
      title: prod.title,
      slug: prod.slug,
      image: prod.image,
      price: prod.price,
      mrp: prod.mrp,
      qty,
      size: item.size || '',
      color: item.color || '',
      trouserSize: item.trouserSize || '',
    });
  }

  if (validatedItems.length === 0) {
    return res.status(400).json({ error: 'Selected items are no longer available.' });
  }

  const comboDiscount = totalQty >= 2 ? Math.round((subtotal * comboPct) / 100 * 100) / 100 : 0;
  let couponDiscount = 0;
  let appliedCoupon = '';

  if (couponCode) {
    const coupon = db
      .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1')
      .get(String(couponCode).trim().toUpperCase());
    if (coupon && subtotal >= coupon.min_order) {
      let d = coupon.type === 'percent' ? ((subtotal - comboDiscount) * coupon.value) / 100 : coupon.value;
      if (coupon.max_discount > 0) d = Math.min(d, coupon.max_discount);
      couponDiscount = Math.round(Math.min(d, subtotal - comboDiscount) * 100) / 100;
      appliedCoupon = coupon.code;
    }
  }

  const shippingFee = deliveryOption === 'express' ? expressFee : 0;
  const method = ['gpay', 'phonepe', 'paytm', 'other', 'upi', 'cod'].includes(paymentMethod)
    ? paymentMethod
    : 'gpay';
  const isUpi = method !== 'cod';
  const configuredOnlineDisc = Number(settings.upi_online_discount || 0);
  const onlineDiscount =
    isUpi && configuredOnlineDisc > 0
      ? Math.min(configuredOnlineDisc, Math.max(0, subtotal - comboDiscount - couponDiscount))
      : 0;
  const totalDiscountCouponAndOnline = Math.round((couponDiscount + onlineDiscount) * 100) / 100;
  const total = Math.max(
    1,
    Math.round((subtotal - comboDiscount - totalDiscountCouponAndOnline + shippingFee) * 100) / 100
  );

  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const orderCode = `ORD-${new Date().getFullYear()}-${randomNum}${Date.now().toString().slice(-2)}`;
  const paymentStatus = method === 'cod' ? 'COD Pending' : 'Awaiting UPI Payment';

  const result = db
    .prepare(
      `INSERT INTO orders (
        order_code, customer_name, phone, email, address_json, items_json,
        delivery_option, shipping_fee, subtotal, combo_discount, coupon_code,
        coupon_discount, total, payment_method, payment_status, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Placed')`
    )
    .run(
      orderCode,
      String(address.fullName).trim(),
      String(address.phone).trim(),
      String(email || address.email || '').trim(),
      JSON.stringify(address),
      JSON.stringify(validatedItems),
      deliveryOption === 'express' ? 'express' : 'standard',
      shippingFee,
      subtotal,
      comboDiscount,
      appliedCoupon || (onlineDiscount > 0 ? 'UPI_OFFER' : ''),
      totalDiscountCouponAndOnline,
      total,
      method,
      paymentStatus
    );

  // Decrement product stock
  const decStock = db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?');
  for (const vi of validatedItems) {
    decStock.run(vi.qty, vi.productId);
  }

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({
    order: {
      ...created,
      address: safeJsonParse(created.address_json, {}),
      items: safeJsonParse(created.items_json, []),
    },
  });
});

// Confirm UPI payment redirect / attach optional UTR reference
router.post('/orders/:orderCode/confirm-upi', (req, res) => {
  const { orderCode } = req.params;
  const utr = String(req.body?.utr || '').trim().slice(0, 40);
  const existing = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(orderCode);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const nextStatus = utr ? 'UPI Paid (Verify UTR)' : 'UPI Submitted';
  db.prepare(
    "UPDATE orders SET utr_number = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(utr, nextStatus, existing.id);

  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(existing.id);
  res.json({
    order: {
      ...updated,
      address: safeJsonParse(updated.address_json, {}),
      items: safeJsonParse(updated.items_json, []),
    },
  });
});

// Track order by Order Code or Phone number
router.get('/orders/track', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ orders: [] });

  const rows = db
    .prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) OR phone = ? ORDER BY id DESC LIMIT 20')
    .all(q, q);

  res.json({
    orders: rows.map((r) => ({
      ...r,
      address: safeJsonParse(r.address_json, {}),
      items: safeJsonParse(r.items_json, []),
    })),
  });
});

// Fetch single order by order_code
router.get('/orders/:orderCode', (req, res) => {
  const row = db.prepare('SELECT * FROM orders WHERE order_code = ?').get(req.params.orderCode);
  if (!row) return res.status(404).json({ error: 'Order not found' });
  res.json({
    order: {
      ...row,
      address: safeJsonParse(row.address_json, {}),
      items: safeJsonParse(row.items_json, []),
    },
  });
});

// Submit support ticket from /help
router.post('/support', (req, res) => {
  const { name, contact, order_code, category, message } = req.body || {};
  if (!name || !contact || !message) {
    return res.status(400).json({ error: 'Please fill in your name, phone/email, and message.' });
  }
  const result = db
    .prepare(
      'INSERT INTO support_tickets (name, contact, order_code, category, message) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      String(name).trim(),
      String(contact).trim(),
      String(order_code || '').trim(),
      String(category || 'General').trim(),
      String(message).trim()
    );
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ ticket });
});

module.exports = router;
