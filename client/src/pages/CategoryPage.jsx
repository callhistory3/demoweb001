import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Heart, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

export default function CategoryPage() {
  const { slug } = useParams();
  const { settings, categories, cartTotals, wishlist, setCartDrawerOpen } = useStore();
  const navigate = useNavigate();

  const activeSlug = slug || (categories[0] && categories[0].slug) || 'jackets';
  const activeCat = categories.find((c) => c.slug === activeSlug) || {
    name: 'All Products',
    slug: activeSlug,
    banner_subtitle: 'Free Delivery',
  };

  const [products, setProducts] = useState([]);
  const [sort, setSort] = useState('default');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/store/products?category=${encodeURIComponent(activeSlug)}&sort=${encodeURIComponent(sort)}`)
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
  }, [activeSlug, sort]);

  return (
    <div className="store-shell">
      <header className="sub-header">
        <div className="sub-header-inner">
          <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
            <ChevronLeft size={22} />
          </button>
          <Link to="/home" className="brand-wordmark" style={{ fontSize: 24 }}>
            {settings.store_name || 'shopbazaar'}
          </Link>
          <div className="header-actions">
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={20} color="#9f2089" fill={wishlist.length > 0 ? '#ed3843' : 'none'} />
            </Link>
            <button type="button" className="icon-btn" onClick={() => setCartDrawerOpen(true)} aria-label="Cart">
              <ShoppingCart size={20} color="#570D48" />
              <span className="cart-badge">{cartTotals.totalItems}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Circular Scrollable Category Icons */}
      <div className="cat-strip-wrap">
        <div className="container">
          <div className="cat-strip">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className={`cat-circle-item ${cat.slug === activeSlug ? 'active' : ''}`}
              >
                <div className="cat-circle-ring">
                  <img src={cat.icon} alt={cat.name} className="cat-circle-img" />
                </div>
                <span className="cat-circle-label">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <main className="container" style={{ flex: 1, paddingBottom: 28 }}>
        {/* Purple Gradient Promo Banner */}
        <div className="category-promo-banner">
          <div>
            <div className="promo-eyebrow">SHOP YOUR STYLE</div>
            <h1 className="promo-heading">{activeCat.name}</h1>
            <div className="promo-sub">{activeCat.banner_subtitle || 'Free Delivery'}</div>
          </div>
          <div className="promo-badge-box">
            {(settings.store_display_name || 'S').charAt(0).toUpperCase()}
          </div>
        </div>

        <div className="section-header">
          <div>
            <h2 className="section-title">{activeCat.name} For You</h2>
            <p className="section-subtitle">{products.length} items available</p>
          </div>
          <select
            className="field-select"
            style={{ width: 'auto', minHeight: 38, padding: '6px 12px', fontSize: 13 }}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
          >
            <option value="default">Sort: Recommended</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#7e808c' }}>Loading products...</div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No products in this category yet</div>
            <Link to="/home" className="btn-solid-brand" style={{ padding: '0 22px', marginTop: 10 }}>
              Browse All Deals
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
