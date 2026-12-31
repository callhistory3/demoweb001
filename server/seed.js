const fs = require('node:fs');
const path = require('node:path');
const { db, setSetting, slugify } = require('./db');
const { hashPassword } = require('./auth');

const DEFAULT_SETTINGS = {
  store_name: 'shopbazaar',
  store_display_name: 'ShopBazaar',
  tagline: 'Lowest Prices Best Quality Shopping',
  sub_tagline: 'Trusted by Families Across India',
  primary_color: '#9F2089',
  accent_dark: '#570D48',
  seller_name: 'ShopBazaar Official',
  support_email: 'support@shopbazaar.local',
  support_phone: '+91 98765 43210',
  express_shipping_fee: '49',
  combo_discount_pct: '10',
  daily_deals_hours: '10',
  upi_id: 'shopbazaar@upi',
  upi_payee_name: 'ShopBazaar',
  upi_online_discount: '33',
  upi_show_gpay: '1',
  upi_show_phonepe: '1',
  upi_show_paytm: '1',
  upi_show_other: '1',
  upi_default_app: 'phonepe',
  upi_redirect_mode: 'user_choice',
  upi_other_target: 'phonepe',
  enable_cod: '0',
  copyright_text: '© 2026 ShopBazaar Commerce Pvt. Ltd. All rights reserved.',
};

const CATEGORIES = [
  { name: 'Jackets', slug: 'jackets', icon: '/images/catalog/jacket-01.jpg', banner_subtitle: '52 Unique Winter Styles • Free Delivery', sort_order: 1 },
  { name: 'Combo Pairs', slug: 'combo-pairs', icon: '/images/catalog/combo-01.jpg', banner_subtitle: '23 Complete Outfit Combos • Free Delivery', sort_order: 2 },
  { name: 'Grocery', slug: 'grocery', icon: '/images/catalog/grocery-01.jpg', banner_subtitle: 'Dry Fruits & Essentials • Free Delivery', sort_order: 3 },
  { name: 'Home and Kitchen', slug: 'home-and-kitchen', icon: '/images/catalog/home-and-kitchen-01.jpg', banner_subtitle: 'Useful Upgrades for Every Home', sort_order: 4 },
  { name: 'Smart Gadget', slug: 'smart-gadget', icon: '/images/catalog/smart-gadget-01.jpg', banner_subtitle: 'Popular Tech Deals • Free Delivery', sort_order: 5 },
  { name: 'Mobiles', slug: 'mobiles', icon: '/images/catalog/mobiles-01.jpg', banner_subtitle: '5G Smartphones & Value Handsets', sort_order: 6 },
  { name: 'TV & Appliances', slug: 'tv-appliances', icon: '/images/catalog/tv-appliances-01.jpg', banner_subtitle: 'Energy Efficient Home Appliances', sort_order: 7 },
  { name: 'Beauty, Toys & Sports', slug: 'beauty-toys-sports', icon: '/images/catalog/beauty-toys-sports-01.jpg', banner_subtitle: 'Personal Care & Daily Essentials', sort_order: 8 },
  { name: 'Electronics & Accessories', slug: 'electronics-accessories', icon: '/images/catalog/electronics-accessories-01.jpg', banner_subtitle: 'Work & Study Tech', sort_order: 9 },
  { name: 'Bags & Luggage', slug: 'bags-luggage', icon: '/images/catalog/bags-luggage-01.jpg', banner_subtitle: 'Backpacks & Travel Gear', sort_order: 10 },
  { name: 'Women Fashion', slug: 'women-fashion', icon: '/images/catalog/women-fashion-01.jpg', banner_subtitle: 'Ethnic & Everyday Styles', sort_order: 11 },
  { name: 'Men Fashion', slug: 'men-fashion', icon: '/images/catalog/men-fashion-01.jpg', banner_subtitle: 'Shirts, Shackets & Casualwear', sort_order: 12 },
  { name: 'Footwear', slug: 'footwear', icon: '/images/catalog/footwear-01.jpg', banner_subtitle: 'Trendy Sneakers & Casuals', sort_order: 13 },
];

const CATEGORY_META = {
  jackets: {
    home_section: 'jackets',
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'],
    trouser_sizes: [],
    desc: (t) => `Upgrade your cold-weather wardrobe with the ${t}. Engineered for warmth, clean urban silhouettes, and effortless layering over tees or knitwear.`,
    highlights: ['Warm wind-resistant winter outer shell', 'Soft breathable inner fleece lining', 'Smooth heavy-duty front zipper & deep pockets', 'Easy-care fabric ideal for daily winter wear'],
  },
  'combo-pairs': {
    home_section: 'combo-pairs',
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'],
    trouser_sizes: ['28', '30', '32', '34', '36', '38', '40', '42'],
    desc: (t) => `Ready-to-wear 2-piece coordinated menswear set: ${t}. Matched in tone and tailored for effortless daily office, college, or evening styling.`,
    highlights: ['Complete 2-piece coordinated Overshirt + Trouser set', 'Breathable cotton-rich pre-washed fabric', 'Separate Shirt & Trouser size selection for ideal fit', 'Fade-resistant dyes & neat reinforced stitching'],
  },
  grocery: {
    home_section: 'dry-fruits',
    sizes: ['1 Kg Pack', '2 Kg Family Saver'],
    trouser_sizes: [],
    desc: (t) => `Fresh-crop hand-sorted nutrition with ${t}. Hygienically packed in reusable food-grade airtight jars to preserve natural crunch and aroma.`,
    highlights: ['100% natural, unbleached export-grade dry fruits', 'Reusable airtight PET jars lock in crisp freshness', 'Zero artificial preservatives or added colors', 'FSSAI certified hygienic pantry packaging'],
  },
  'home-and-kitchen': {
    home_section: 'home-kitchen',
    sizes: ['8-Piece Set', '10-Piece Pro Set'],
    trouser_sizes: [],
    desc: (t) => `Upgrade everyday cooking with the ${t}. Built for Indian kitchens with durable heat-safe PFOA-free coating and effortless cleaning.`,
    highlights: ['PFOA-free 3-layer non-stick coating', 'Compatible with gas stoves & induction cooktops', 'Ergonomic cool-touch handles & tempered glass lids', 'Easy-clean stain-resistant modern finish'],
  },
  'smart-gadget': {
    home_section: 'smart-gadgets',
    sizes: ['Standard Edition'],
    trouser_sizes: [],
    desc: (t) => `Experience smart everyday convenience with the ${t}. Engineered with crisp performance, Bluetooth 5.3 connectivity, and long battery endurance.`,
    highlights: ['Latest Bluetooth 5.3 stable low-latency pairing', 'High-clarity acoustics / vivid AMOLED display', 'Includes charging cable & user guide in box', '1-Year brand replacement warranty support'],
  },
  'women-fashion': {
    home_section: 'women-fashion',
    sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
    trouser_sizes: [],
    desc: (t) => `Graceful everyday and festive elegance with the ${t}. Tailored in breathable skin-friendly cotton blends with rich colorfast prints.`,
    highlights: ['Soft breathable cotton & rayon-cotton fabric', 'Colorfast ethnic block & floral motifs', 'Comfort-fit styling & neat overlock seams', 'Easy home hand/machine wash maintenance'],
  },
  'men-fashion': {
    home_section: '',
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    trouser_sizes: [],
    desc: (t) => `Sharp everyday menswear styling with the ${t}. Tailored for breathable all-day comfort and clean modern silhouettes.`,
    highlights: ['Pre-washed zero-shrinkage cotton-rich fabric', 'Modern tailored fit for office & casual wear', 'Durable colorfast dyes & quality buttons'],
  },
  mobiles: {
    home_section: '',
    sizes: ['6GB / 128GB', '8GB / 256GB', '12GB / 512GB'],
    trouser_sizes: [],
    desc: (t) => `Fast 5G performance and all-day battery life with the ${t}. Featuring a vivid high-refresh-rate screen, sharp multi-lens camera system, and rapid Type-C charging.`,
    highlights: ['Dual 5G SIM support with clean smooth OS', '5000mAh+ battery with fast charger in box', 'High-resolution OIS / AI multi-camera array', '1 Year manufacturer warranty'],
  },
  'tv-appliances': {
    home_section: '',
    sizes: ['1200mm Sweep'],
    trouser_sizes: [],
    desc: (t) => `Cut electricity bills by up to 65% with the ${t}. Engineered with whisper-quiet brushless DC motor technology and superior inverter run-time.`,
    highlights: ['Ultra-low 28W power consumption (BEE 5-Star)', 'Smart RF remote with Boost, Sleep & Timer modes', 'Runs up to 3× longer on home inverter', '2-Year warranty & rust-resistant blades'],
  },
  'beauty-toys-sports': {
    home_section: '',
    sizes: ['Combo Pack of 3', 'Jumbo Salon Pack'],
    trouser_sizes: [],
    desc: (t) => `Nourish and revitalize with the ${t}. Dermatologically tested, paraben-free formulations crafted for Indian weather and daily smooth shine.`,
    highlights: ['Paraben, mineral-oil & harsh-sulfate free', 'Enriched with pro-keratin, argan oil & vitamin E', 'Visible frizz control & softness from first wash', 'Suitable for all hair types'],
  },
  'electronics-accessories': {
    home_section: '',
    sizes: ['8GB / 512GB SSD', '16GB / 512GB SSD'],
    trouser_sizes: [],
    desc: (t) => `Power through study, coding, and office multitasking on the ${t}. Built with rapid NVMe SSD boot times, crisp Full HD anti-glare visuals, and all-day portability.`,
    highlights: ['Fast NVMe PCIe SSD storage & dual-channel RAM', 'Full HD micro-edge anti-glare display', 'Windows 11 pre-installed + HD privacy webcam', 'Wi-Fi 6, Bluetooth 5.3 & USB-C fast charge'],
  },
  'bags-luggage': {
    home_section: '',
    sizes: ['28 Litres', '32 Litres', '38 Litres'],
    trouser_sizes: [],
    desc: (t) => `Carry your laptop, books, and travel essentials comfortably with the ${t}. Crafted from water-resistant fabric with breathable mesh back padding.`,
    highlights: ['Cushioned shock-absorbing 15.6" laptop sleeve', 'Water-resistant polyester shell & smooth zippers', 'Ergonomic S-curve padded shoulder straps', 'Luggage trolley strap & organized front pockets'],
  },
  footwear: {
    home_section: '',
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    trouser_sizes: [],
    desc: (t) => `Step out in cushioned comfort with the ${t}. Designed with responsive EVA midsoles, breathable uppers, and anti-skid traction outsoles.`,
    highlights: ['Memory-foam cushioned insole for all-day comfort', 'Lightweight shock-absorbing sculpted sole', 'Breathable wipe-clean upper panels', 'High-grip anti-skid rubber outsole'],
  },
};

function buildCatalogFromManifest() {
  const manifestPath = path.join(__dirname, 'catalog-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const all = [];
  let globalIdx = 0;

  for (const [catSlug, items] of Object.entries(manifest)) {
    const meta = CATEGORY_META[catSlug] || CATEGORY_META.jackets;
    items.forEach((item, idx) => {
      globalIdx++;
      const discountPct = Math.max(10, Math.round(((item.mrp - item.price) / item.mrp) * 100));
      const offerPrice = Math.max(99, Math.round(item.price * 0.88));
      const extraOff = Math.max(30, Math.round(item.price * 0.12));
      const nextImg = items[(idx + 1) % items.length]?.image || item.image;
      all.push({
        title: item.title,
        slug: `${slugify(item.title)}-${globalIdx}`,
        category_slug: catSlug,
        home_section: meta.home_section,
        price: item.price,
        mrp: item.mrp,
        discount_pct: discountPct,
        special_offer_text: `₹${offerPrice} with 2 Special Offers`,
        urgency_text: `₹${extraOff} off | Order NOW`,
        rating: Number((4.1 + ((globalIdx * 3) % 6) * 0.1).toFixed(1)),
        review_count: 680 + ((globalIdx * 317 + item.price * 3) % 4200),
        stock: 35 + ((globalIdx * 11) % 95),
        image: item.image,
        images: item.image === nextImg ? [item.image] : [item.image, nextImg],
        description: meta.desc(item.title),
        highlights: meta.highlights,
        sizes: meta.sizes,
        colors: [item.color || 'Default'],
        trouser_sizes: meta.trouser_sizes,
        seller_name: 'ShopBazaar Official',
        is_trusted: 1,
        is_featured: idx < 4 ? 1 : 0,
        is_active: 1,
      });
    });
  }
  return all;
}

const SAMPLE_REVIEWS = [
  { author_name: 'Pooja Sharma', rating: 5, title: 'Superb Quality & Fitting', body: 'Really impressed with the build quality and finishing! Stitching and material feel way above this price point. Totally worth buying.' },
  { author_name: 'Ananya Patel', rating: 5, title: 'Awesome Deal', body: 'Extremely fast delivery and neat packaging. Looks identical to the photos shown on the product page. Very comfortable for daily use.' },
  { author_name: 'Sneha Kulkarni', rating: 4, title: 'Value For Money', body: 'Great value for money! Sizing was spot on as per the chart and delivery was completely free. Highly recommended.' },
  { author_name: 'Aarav Sharma', rating: 5, title: 'Worth Every Rupee!', body: 'Second order from this store. Extra combo savings worked smoothly at checkout and the item arrived in 3 days.' },
  { author_name: 'Rohit Verma', rating: 4, title: 'Great Look & Finish', body: 'Very stylish and practical. Packaging was clean and intact. Will definitely shop again from this store.' },
];

function seedDatabase(force = false) {
  const existingProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  const existingAdmins = db.prepare('SELECT COUNT(*) as count FROM admins').get().count;

  if (force) {
    db.exec(`
      DELETE FROM reviews;
      DELETE FROM products;
      DELETE FROM categories;
      DELETE FROM banners;
      DELETE FROM coupons;
    `);
  }

  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    const exists = db.prepare('SELECT key FROM settings WHERE key = ?').get(k);
    if (!exists) setSetting(k, v);
  }

  if (existingAdmins === 0) {
    db.prepare('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)').run(
      'admin@shopbazaar.com',
      'Store Administrator',
      hashPassword('admin123')
    );
  }

  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
  if (catCount === 0 || force) {
    const insertCat = db.prepare(
      'INSERT OR IGNORE INTO categories (name, slug, icon, banner_subtitle, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    for (const c of CATEGORIES) {
      insertCat.run(c.name, c.slug, c.icon, c.banner_subtitle, c.sort_order);
    }
  }

  const bannerCount = db.prepare('SELECT COUNT(*) as count FROM banners').get().count;
  if (bannerCount === 0 || force) {
    const insertBanner = db.prepare(
      'INSERT INTO banners (title, subtitle, cta_text, target_url, image, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)'
    );
    insertBanner.run('JACKET SALE', 'UP TO 70% OFF', 'SHOP NOW', '#jackets', '/images/hero-jacket-sale.jpg', 1);
    insertBanner.run('COMBO PAIRS FEST', 'EXTRA 10% OFF ON 2+ ITEMS', 'EXPLORE COMBOS', '#combo-pairs', '/images/hero-jacket-sale.jpg', 2);
  }

  if (existingProducts === 0 || force) {
    const catalog = buildCatalogFromManifest();
    db.exec('BEGIN TRANSACTION;');
    try {
      const insertProduct = db.prepare(`
        INSERT INTO products (
          title, slug, category_slug, home_section, price, mrp, discount_pct,
          special_offer_text, urgency_text, rating, review_count, stock,
          image, images, description, highlights, sizes, colors, trouser_sizes,
          seller_name, is_trusted, is_featured, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertReview = db.prepare(
        'INSERT INTO reviews (product_id, author_name, rating, title, body, photos, helpful_yes, helpful_no) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );

      for (const p of catalog) {
        const result = insertProduct.run(
          p.title,
          p.slug,
          p.category_slug,
          p.home_section,
          p.price,
          p.mrp,
          p.discount_pct,
          p.special_offer_text,
          p.urgency_text,
          p.rating,
          p.review_count,
          p.stock,
          p.image,
          JSON.stringify(p.images),
          p.description,
          JSON.stringify(p.highlights),
          JSON.stringify(p.sizes),
          JSON.stringify(p.colors),
          JSON.stringify(p.trouser_sizes),
          p.seller_name,
          p.is_trusted,
          p.is_featured,
          p.is_active
        );
        const productId = Number(result.lastInsertRowid);
        for (let i = 0; i < 3; i++) {
          const rev = SAMPLE_REVIEWS[(productId + i) % SAMPLE_REVIEWS.length];
          const revPhotos = i === 0 ? [p.image] : [];
          insertReview.run(productId, rev.author_name, rev.rating, rev.title, rev.body, JSON.stringify(revPhotos), 3 + i * 2, 0);
        }
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  const couponCount = db.prepare('SELECT COUNT(*) as count FROM coupons').get().count;
  if (couponCount === 0 || force) {
    const insertCoupon = db.prepare(
      'INSERT OR IGNORE INTO coupons (code, type, value, min_order, max_discount, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    insertCoupon.run('WELCOME10', 'percent', 10, 499, 300);
    insertCoupon.run('SAVE100', 'flat', 100, 999, 100);
    insertCoupon.run('WINTER15', 'percent', 15, 1199, 500);
  }
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  seedDatabase(force);
  const count = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  const uniqueImages = db.prepare('SELECT COUNT(DISTINCT image) as c FROM products').get().c;
  const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get().c;
  console.log(`Database seeded: ${count} products (${uniqueImages} unique photos) across ${catCount} categories.`);
}

module.exports = { seedDatabase };
