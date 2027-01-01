// Static GitHub Pages fallback layer (only activated when VITE_STATIC_MODE=true).
// Full-stack Node/Express + SQLite mode never loads or runs this interceptor.

const LS_KEY = 'sb_static_db_v3';
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function prefixAsset(url) {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (BASE && url.startsWith(BASE + '/')) return url;
  if (url.startsWith('/')) return `${BASE}${url}`;
  return url;
}

function fixProductAssets(p) {
  return {
    ...p,
    image: prefixAsset(p.image),
    images: Array.isArray(p.images) ? p.images.map(prefixAsset) : [prefixAsset(p.image)],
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

let dbCache = null;

async function loadStaticDb() {
  if (dbCache) return dbCache;
  try {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      dbCache = JSON.parse(saved);
      return dbCache;
    }
  } catch {
    // ignore corrupted storage
  }
  const res = await nativeFetch(`${BASE}/static-catalog.json`);
  const seed = await res.json();
  dbCache = {
    settings: seed.settings || {},
    categories: (seed.categories || []).map((c) => ({ ...c, icon: prefixAsset(c.icon) })),
    banners: (seed.banners || []).map((b) => ({ ...b, image: prefixAsset(b.image) })),
    products: (seed.products || []).map(fixProductAssets),
    coupons: seed.coupons || [],
    reviews: (seed.reviews || []).map((r) => ({
      ...r,
      photos: Array.isArray(r.photos) ? r.photos.map(prefixAsset) : [],
    })),
    orders: [],
    tickets: [],
  };
  saveStaticDb();
  return dbCache;
}

function saveStaticDb() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(dbCache));
  } catch {
    // storage quota fallback
  }
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const nativeFetch = window.fetch.bind(window);

export function installStaticApiFallback() {
  window.fetch = async (input, init = {}) => {
    const rawUrl = typeof input === 'string' ? input : input?.url || '';
    if (!rawUrl.startsWith('/api/')) {
      return nativeFetch(input, init);
    }

    const db = await loadStaticDb();
    const urlObj = new URL(rawUrl, window.location.origin);
    const pathname = urlObj.pathname;
    const method = (init.method || 'GET').toUpperCase();
    let body = {};
    if (init.body && typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = {};
      }
    }

    // === STOREFRONT API ===
    if (pathname === '/api/store/bootstrap' && method === 'GET') {
      const categories = db.categories
        .filter((c) => c.is_active !== 0)
        .map((c) => ({
          ...c,
          product_count: db.products.filter((p) => p.category_slug === c.slug && p.is_active !== false).length,
        }));
      return jsonResp({
        settings: db.settings,
        categories,
        banners: db.banners.filter((b) => b.is_active !== 0),
      });
    }

    if (pathname === '/api/store/products' && method === 'GET') {
      const cat = urlObj.searchParams.get('category');
      const section = urlObj.searchParams.get('section');
      const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
      const sort = urlObj.searchParams.get('sort') || 'default';
      let list = db.products.filter((p) => p.is_active !== false);
      if (cat && cat !== 'all') list = list.filter((p) => p.category_slug === cat);
      if (section) list = list.filter((p) => p.home_section === section);
      if (q) {
        list = list.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            p.category_slug.toLowerCase().includes(q)
        );
      }
      list = [...list];
      if (sort === 'price_asc') list.sort((a, b) => a.price - b.price);
      else if (sort === 'price_desc') list.sort((a, b) => b.price - a.price);
      else if (sort === 'discount') list.sort((a, b) => b.discount_pct - a.discount_pct);
      else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
      return jsonResp({ products: list, total: list.length });
    }

    const prodMatch = pathname.match(/^\/api\/store\/products\/([^/]+)$/);
    if (prodMatch && method === 'GET') {
      const key = decodeURIComponent(prodMatch[1]);
      const product = db.products.find((p) => p.slug === key || String(p.id) === key);
      if (!product) return jsonResp({ error: 'Product not found' }, 404);
      const reviews = db.reviews.filter((r) => r.product_id === product.id);
      const related = db.products
        .filter((p) => p.category_slug === product.category_slug && p.id !== product.id)
        .slice(0, 8);
      const category = db.categories.find((c) => c.slug === product.category_slug) || null;
      return jsonResp({ product, category, reviews, related });
    }

    const revPostMatch = pathname.match(/^\/api\/store\/products\/(\d+)\/reviews$/);
    if (revPostMatch && method === 'POST') {
      const productId = Number(revPostMatch[1]);
      const review = {
        id: Date.now(),
        product_id: productId,
        author_name: body.author_name || 'Customer',
        rating: Number(body.rating || 5),
        title: body.title || 'Great product',
        body: body.body || '',
        photos: [],
        helpful_yes: 0,
        helpful_no: 0,
        is_approved: 1,
        created_at: new Date().toISOString(),
      };
      db.reviews.unshift(review);
      const p = db.products.find((x) => x.id === productId);
      if (p) p.review_count = (p.review_count || 0) + 1;
      saveStaticDb();
      return jsonResp({ review }, 201);
    }

    const voteMatch = pathname.match(/^\/api\/store\/reviews\/(\d+)\/vote$/);
    if (voteMatch && method === 'POST') {
      const rev = db.reviews.find((r) => r.id === Number(voteMatch[1]));
      if (!rev) return jsonResp({ error: 'Review not found' }, 404);
      if (body.helpful !== false) rev.helpful_yes = (rev.helpful_yes || 0) + 1;
      else rev.helpful_no = (rev.helpful_no || 0) + 1;
      saveStaticDb();
      return jsonResp({ review: rev });
    }

    if (pathname === '/api/store/coupons/validate' && method === 'POST') {
      const code = String(body.code || '').trim().toUpperCase();
      const subtotal = Number(body.subtotal || 0);
      const c = db.coupons.find((x) => x.code.toUpperCase() === code && x.is_active);
      if (!c) return jsonResp({ error: 'Invalid or expired coupon code.' }, 404);
      if (subtotal < c.min_order) return jsonResp({ error: `Minimum order ₹${c.min_order} required.` }, 400);
      let d = c.type === 'percent' ? (subtotal * c.value) / 100 : c.value;
      if (c.max_discount > 0) d = Math.min(d, c.max_discount);
      return jsonResp({ coupon: { ...c, discount: Math.round(d * 100) / 100 } });
    }

    if (pathname === '/api/store/orders' && method === 'POST') {
      const items = (body.items || []).map((i) => {
        const p = db.products.find((x) => x.id === Number(i.productId)) || {};
        return {
          productId: p.id,
          title: p.title || 'Product',
          slug: p.slug || '',
          image: p.image || '',
          price: Number(p.price || 0),
          mrp: Number(p.mrp || 0),
          qty: Number(i.qty || 1),
          size: i.size || '',
          color: i.color || '',
          trouserSize: i.trouserSize || '',
        };
      });
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const totalQty = items.reduce((s, i) => s + i.qty, 0);
      const comboPct = Number(db.settings.combo_discount_pct || 10);
      const comboDiscount = totalQty >= 2 ? Math.round(((subtotal * comboPct) / 100) * 100) / 100 : 0;
      const shippingFee = body.deliveryOption === 'express' ? Number(db.settings.express_shipping_fee || 49) : 0;
      const onlineDisc = body.paymentMethod !== 'cod' ? Number(db.settings.upi_online_discount || 0) : 0;
      const total = Math.max(1, Math.round((subtotal - comboDiscount - onlineDisc + shippingFee) * 100) / 100);
      const orderCode = `ORD-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
      const order = {
        id: Date.now(),
        order_code: orderCode,
        customer_name: body.address?.fullName || 'Customer',
        phone: body.address?.phone || '',
        email: body.email || '',
        address: body.address || {},
        items,
        delivery_option: body.deliveryOption || 'standard',
        shipping_fee: shippingFee,
        subtotal,
        combo_discount: comboDiscount,
        coupon_code: body.couponCode || '',
        coupon_discount: onlineDisc,
        total,
        payment_method: body.paymentMethod || 'phonepe',
        payment_status: body.paymentMethod === 'cod' ? 'COD Pending' : 'Awaiting UPI Payment',
        utr_number: '',
        status: 'Placed',
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      };
      db.orders.unshift(order);
      saveStaticDb();
      return jsonResp({ order }, 201);
    }

    if (pathname === '/api/store/orders/track' && method === 'GET') {
      const q = (urlObj.searchParams.get('q') || '').trim().toUpperCase();
      const found = db.orders.filter(
        (o) => o.order_code.toUpperCase() === q || String(o.phone) === q
      );
      return jsonResp({ orders: found });
    }

    const orderGetMatch = pathname.match(/^\/api\/store\/orders\/([^/]+)$/);
    if (orderGetMatch && method === 'GET') {
      const code = decodeURIComponent(orderGetMatch[1]);
      const order = db.orders.find((o) => o.order_code === code);
      if (!order) return jsonResp({ error: 'Order not found' }, 404);
      return jsonResp({ order });
    }

    if (pathname === '/api/store/support' && method === 'POST') {
      const ticket = {
        id: Date.now(),
        ...body,
        status: 'Open',
        admin_reply: '',
        created_at: new Date().toISOString(),
      };
      db.tickets.unshift(ticket);
      saveStaticDb();
      return jsonResp({ ticket }, 201);
    }

    // === ADMIN API (STATIC BROWSER SESSION MODE) ===
    if (pathname === '/api/admin/login' && method === 'POST') {
      if (
        String(body.email || '').toLowerCase() === 'admin@shopbazaar.com' &&
        body.password === 'admin123'
      ) {
        return jsonResp({
          token: 'static-admin-token',
          admin: { id: 1, email: 'admin@shopbazaar.com', name: 'Store Administrator' },
        });
      }
      return jsonResp({ error: 'Invalid email or password.' }, 401);
    }

    if (pathname === '/api/admin/me') {
      return jsonResp({ admin: { id: 1, email: 'admin@shopbazaar.com', name: 'Store Administrator' } });
    }

    if (pathname === '/api/admin/upload' && method === 'POST') {
      const file = init.body instanceof FormData ? init.body.get('image') : null;
      if (!file) return jsonResp({ error: 'No image selected' }, 400);
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      return jsonResp({ url: dataUrl });
    }

    if (pathname === '/api/admin/dashboard') {
      const revenue = db.orders.reduce((s, o) => s + Number(o.total || 0), 0);
      const categoryBreakdown = db.categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        product_count: db.products.filter((p) => p.category_slug === c.slug).length,
      }));
      return jsonResp({
        stats: {
          revenue,
          totalOrders: db.orders.length,
          pendingOrders: db.orders.filter((o) => ['Placed', 'Confirmed', 'Packed'].includes(o.status)).length,
          totalProducts: db.products.length,
          activeProducts: db.products.filter((p) => p.is_active !== false).length,
          totalCategories: db.categories.length,
          openTickets: db.tickets.filter((t) => t.status === 'Open').length,
          totalReviews: db.reviews.length,
        },
        statusBreakdown: [],
        categoryBreakdown,
        recentOrders: db.orders.slice(0, 8),
        lowStockProducts: db.products.slice(0, 5),
      });
    }

    if (pathname === '/api/admin/products' && method === 'GET') {
      return jsonResp({ products: db.products });
    }

    if (pathname === '/api/admin/products' && method === 'POST') {
      const p = fixProductAssets({
        id: Date.now(),
        ...body,
        slug: slugify(body.title || `prod-${Date.now()}`),
        discount_pct: body.mrp > body.price ? Math.round(((body.mrp - body.price) / body.mrp) * 100) : 0,
        is_active: body.is_active !== false,
      });
      db.products.unshift(p);
      saveStaticDb();
      return jsonResp({ product: p }, 201);
    }

    if (pathname === '/api/admin/products/bulk' && method === 'POST') {
      const items = Array.isArray(body.products) ? body.products : [];
      const existingTitles = new Set(db.products.map((p) => p.title.toLowerCase()));
      const duplicates = [];
      const invalid = [];
      const valid = [];
      items.forEach((raw, idx) => {
        const title = String(raw.title || raw.name || '').trim();
        const price = Number(raw.price);
        if (title.length < 2 || !Number.isFinite(price) || price <= 0) {
          invalid.push({ index: idx + 1, title, errors: ['Invalid title or price'] });
          return;
        }
        if (existingTitles.has(title.toLowerCase())) {
          duplicates.push({ index: idx + 1, title, reason: 'Already exists' });
          return;
        }
        existingTitles.add(title.toLowerCase());
        valid.push(fixProductAssets({ id: Date.now() + idx, ...raw, title, price, mrp: Number(raw.mrp || price), slug: slugify(raw.slug || title) }));
      });
      if (!body.dry_run) {
        db.products.unshift(...valid);
        saveStaticDb();
      }
      return jsonResp({
        dry_run: Boolean(body.dry_run),
        total: items.length,
        valid_count: valid.length,
        created: body.dry_run ? 0 : valid.length,
        skipped_duplicates: duplicates.length,
        invalid_count: invalid.length,
        duplicates,
        invalid,
      });
    }

    const adminProdMatch = pathname.match(/^\/api\/admin\/products\/(\d+)$/);
    if (adminProdMatch) {
      const id = Number(adminProdMatch[1]);
      if (method === 'PUT') {
        const idx = db.products.findIndex((p) => p.id === id);
        if (idx >= 0) {
          db.products[idx] = fixProductAssets({ ...db.products[idx], ...body });
          saveStaticDb();
          return jsonResp({ product: db.products[idx] });
        }
      }
      if (method === 'DELETE') {
        db.products = db.products.filter((p) => p.id !== id);
        saveStaticDb();
        return jsonResp({ ok: true });
      }
    }

    if (pathname === '/api/admin/categories' && method === 'GET') {
      return jsonResp({
        categories: db.categories.map((c) => ({
          ...c,
          product_count: db.products.filter((p) => p.category_slug === c.slug).length,
        })),
      });
    }
    if (pathname === '/api/admin/orders' && method === 'GET') return jsonResp({ orders: db.orders });
    if (pathname === '/api/admin/banners' && method === 'GET') return jsonResp({ banners: db.banners });
    if (pathname === '/api/admin/coupons' && method === 'GET') return jsonResp({ coupons: db.coupons });
    if (pathname === '/api/admin/tickets' && method === 'GET') return jsonResp({ tickets: db.tickets });
    if (pathname === '/api/admin/reviews' && method === 'GET') {
      const prodId = urlObj.searchParams.get('product_id');
      let list = db.reviews;
      if (prodId && prodId !== 'all') list = list.filter((r) => String(r.product_id) === prodId);
      return jsonResp({
        reviews: list.map((r) => {
          const p = db.products.find((x) => x.id === r.product_id) || {};
          return { ...r, product_title: p.title || '', product_image: p.image || '' };
        }),
      });
    }
    if (pathname === '/api/admin/reviews' && method === 'POST') {
      const review = { id: Date.now(), ...body, photos: (body.photos || []).map(prefixAsset), helpful_yes: Number(body.helpful_yes || 0), helpful_no: 0 };
      db.reviews.unshift(review);
      saveStaticDb();
      return jsonResp({ review }, 201);
    }
    if (pathname === '/api/admin/settings' && method === 'GET') return jsonResp({ settings: db.settings });
    if (pathname === '/api/admin/settings' && method === 'PUT') {
      db.settings = { ...db.settings, ...body };
      saveStaticDb();
      return jsonResp({ settings: db.settings });
    }

    return jsonResp({ ok: true });
  };
}
