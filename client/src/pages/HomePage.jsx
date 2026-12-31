import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import Header from '../components/Header';
import ProductCard from '../components/ProductCard';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

const HOME_SECTIONS = [
  { key: 'jackets', id: 'jackets', categorySlug: 'jackets', title: null, subtitle: null, initialShow: 10 },
  { key: 'combo-pairs', id: 'combo-pairs', categorySlug: 'combo-pairs', title: 'Combo Pairs', subtitle: 'Complete outfit combinations', initialShow: 10 },
  { key: 'dry-fruits', id: 'dry-fruits', categorySlug: 'grocery', title: 'Dry Fruits & Grocery', subtitle: 'Fresh airtight family combos', initialShow: 10 },
  { key: 'home-kitchen', id: 'home-kitchen', categorySlug: 'home-and-kitchen', title: 'Home & Kitchen', subtitle: 'Useful upgrades for every home', initialShow: 10 },
  { key: 'smart-gadgets', id: 'smart-gadgets', categorySlug: 'smart-gadget', title: 'Smart Gadgets', subtitle: 'Popular tech, in category order', initialShow: 10 },
  { key: 'women-fashion', id: 'women-fashion', categorySlug: 'women-fashion', title: 'Women Fashion', subtitle: 'Festive kurtas & everyday ethnic sets', initialShow: 10 },
];

export default function HomePage() {
  const { settings, categories, banners } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState({});
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() => Number(settings.daily_deals_hours || 10) * 3600 + 52 * 60 + 36);

  useEffect(() => {
    let active = true;
    fetch('/api/store/products')
      .then((r) => r.json())
      .then((data) => {
        if (active) setProducts(data.products || []);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 10 * 3600));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => clearInterval(t);
  }, [banners.length]);

  const timerText = useMemo(() => {
    const h = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
    const m = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
    const s = String(secondsLeft % 60).padStart(2, '0');
    return `${h}h : ${m}m : ${s}s`;
  }, [secondsLeft]);

  const activeBanner = banners[activeBannerIdx] || {
    title: 'JACKET SALE',
    subtitle: 'UP TO 70% OFF',
    cta_text: 'SHOP NOW',
    target_url: '#jackets',
    image: '/images/hero-jacket-sale.jpg',
  };

  const sectionGroups = useMemo(() => {
    const map = {};
    for (const p of products) {
      if (p.home_section) {
        if (!map[p.home_section]) map[p.home_section] = [];
        map[p.home_section].push(p);
      }
    }
    return map;
  }, [products]);

  const otherProducts = useMemo(
    () => products.filter((p) => !p.home_section),
    [products]
  );

  return (
    <div className="store-shell" id="top">
      <Header />

      {/* Category Quick Strip */}
      {categories.length > 0 && (
        <div className="cat-strip-wrap">
          <div className="container">
            <div className="cat-strip">
              {categories.map((cat) => (
                <Link key={cat.slug} to={`/category/${cat.slug}`} className="cat-circle-item">
                  <div className="cat-circle-ring">
                    <img src={cat.icon} alt={cat.name} className="cat-circle-img" />
                  </div>
                  <span className="cat-circle-label">{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="container" style={{ flex: 1 }}>
        {/* Hero Banner Carousel */}
        <section className="hero-section">
          <a
            href={activeBanner.target_url || '#jackets'}
            className="hero-banner-wrap"
            style={{ display: 'block' }}
            onClick={(e) => {
              const target = activeBanner.target_url || '#jackets';
              if (target.startsWith('#')) {
                e.preventDefault();
                document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            <img
              src={activeBanner.image}
              alt={activeBanner.title}
              className="hero-banner-img"
            />
            <span className="hero-brand-pill">{settings.store_name || 'shopbazaar'}</span>
            {activeBanner.cta_text && (
              <span className="hero-cta-overlay">{activeBanner.cta_text}</span>
            )}
          </a>

          {banners.length > 1 && (
            <div className="hero-dots">
              {banners.map((b, idx) => (
                <button
                  key={b.id || idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  className={`hero-dot ${idx === activeBannerIdx ? 'active' : ''}`}
                  onClick={() => setActiveBannerIdx(idx)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Daily Deals Countdown Bar */}
        <div className="deals-bar">
          <h2 className="deals-title">
            {settings.store_display_name || 'ShopBazaar'} Daily Deals <Zap size={20} color="#eab308" fill="#facc15" />
          </h2>
          <div className="timer-pill">
            <Clock size={15} />
            <span>{timerText}</span>
          </div>
        </div>

        {/* Product Sections */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#7e808c' }}>
            Loading daily deals...
          </div>
        ) : (
          <>
            {HOME_SECTIONS.map((sec) => {
              const list = sectionGroups[sec.key] || [];
              if (list.length === 0) return null;
              const isExpanded = Boolean(expandedSections[sec.key]);
              const visibleList = isExpanded ? list : list.slice(0, sec.initialShow || 8);
              return (
                <section key={sec.key} id={sec.id} className="home-section">
                  {sec.title && (
                    <div className="section-header">
                      <div>
                        <h2 className="section-title">{sec.title}</h2>
                        {sec.subtitle && <p className="section-subtitle">{sec.subtitle}</p>}
                      </div>
                      <Link to={`/category/${sec.categorySlug}`} className="section-count-badge">
                        {list.length} products →
                      </Link>
                    </div>
                  )}
                  <div className="product-grid">
                    {visibleList.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  {list.length > (sec.initialShow || 8) && (
                    <div style={{ textAlign: 'center', marginTop: 14 }}>
                      <button
                        type="button"
                        className="btn-outline-brand"
                        style={{ height: 38, padding: '0 22px', fontSize: 13.5 }}
                        onClick={() =>
                          setExpandedSections((prev) => ({ ...prev, [sec.key]: !prev[sec.key] }))
                        }
                      >
                        {isExpanded ? 'Show Less' : `View All ${list.length} Items`}
                      </button>
                    </div>
                  )}
                </section>
              );
            })}

            {otherProducts.length > 0 && (
              <section id="more-finds" className="home-section">
                <div className="section-header">
                  <div>
                    <h2 className="section-title">Trending Across Categories</h2>
                    <p className="section-subtitle">Men Fashion, Mobiles, Appliances, Beauty, Electronics, Bags &amp; Footwear</p>
                  </div>
                  <Link to="/search" className="section-count-badge">
                    {otherProducts.length} products →
                  </Link>
                </div>
                <div className="product-grid">
                  {(expandedSections.other ? otherProducts : otherProducts.slice(0, 12)).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {otherProducts.length > 12 && (
                  <div style={{ textAlign: 'center', marginTop: 14 }}>
                    <button
                      type="button"
                      className="btn-outline-brand"
                      style={{ height: 38, padding: '0 22px', fontSize: 13.5 }}
                      onClick={() =>
                        setExpandedSections((prev) => ({ ...prev, other: !prev.other }))
                      }
                    >
                      {expandedSections.other ? 'Show Less' : `Load More (${otherProducts.length - 12} more products)`}
                    </button>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
