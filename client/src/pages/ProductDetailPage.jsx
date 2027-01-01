import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  Heart,
  ShoppingCart,
  Star,
  BadgeCheck,
  Sparkles,
  CheckCircle2,
  Play,
  ThumbsUp,
  ThumbsDown,
  ZoomIn,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

const SIZE_CHART = [
  { size: 'S', chest: '38', waist: '30', length: '26.5' },
  { size: 'M', chest: '40', waist: '32', length: '27.5' },
  { size: 'L', chest: '42', waist: '34', length: '28.5' },
  { size: 'XL', chest: '44', waist: '36', length: '29.5' },
  { size: '2XL', chest: '46', waist: '38', length: '30.5' },
  { size: '3XL', chest: '48', waist: '40', length: '31.0' },
  { size: '4XL', chest: '50', waist: '42', length: '31.5' },
];

const AVATAR_COLORS = ['#6b145b', '#b91c7c', '#1d4ed8', '#0f766e', '#7c3aed', '#b45309'];

function getInitials(name) {
  const parts = String(name || 'U').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || 'U').slice(0, 2).toUpperCase();
}

function getAvatarColor(name) {
  let sum = 0;
  for (const ch of String(name || '')) sum += ch.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function buildRatingBreakdown(product, reviews) {
  const total = Math.max(reviews.length, Number(product.review_count || 120));
  const avg = Number(product.rating || 4.3);
  const w5 = avg >= 4.4 ? 0.58 : avg >= 4.1 ? 0.52 : 0.44;
  const w4 = 0.22;
  const w3 = 0.12;
  const w2 = 0.05;
  const c5 = Math.round(total * w5);
  const c4 = Math.round(total * w4);
  const c3 = Math.round(total * w3);
  const c2 = Math.round(total * w2);
  const c1 = Math.max(0, total - (c5 + c4 + c3 + c2));
  const maxC = Math.max(1, c5, c4, c3, c2, c1);
  return [
    { label: 'Excellent', count: c5, pct: Math.round((c5 / maxC) * 100), color: '#038d63' },
    { label: 'Very Good', count: c4, pct: Math.round((c4 / maxC) * 100), color: '#16a34a' },
    { label: 'Good', count: c3, pct: Math.round((c3 / maxC) * 100), color: '#f59e0b' },
    { label: 'Average', count: c2, pct: Math.round((c2 / maxC) * 100), color: '#f97316' },
    { label: 'Poor', count: c1, pct: Math.round((c1 / maxC) * 100), color: '#ef4444' },
  ];
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings, cartTotals, wishlist, toggleWishlist, isWishlisted, addToCart, setCartDrawerOpen, showToast } =
    useStore();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedTrouser, setSelectedTrouser] = useState('');
  const [zoomImage, setZoomImage] = useState(null);
  const [hoverZoom, setHoverZoom] = useState({ active: false, x: 50, y: 50, lensX: 0, lensY: 0 });
  const stageRef = useRef(null);

  const [reviewForm, setReviewForm] = useState({ author_name: '', rating: 5, title: '', body: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    let active = true;
    setLoading(true);
    fetch(`/api/store/products/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res && res.product) {
          const p = res.product;
          setActiveImage(p.image);
          setSelectedSize(p.sizes?.[3] || p.sizes?.[0] || 'Standard');
          setSelectedColor(p.colors?.[0] || 'Default');
          setSelectedTrouser(p.trouser_sizes?.[2] || p.trouser_sizes?.[0] || '');
        }
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    const handleStageMove = (e) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const pctX = (relX / rect.width) * 100;
    const pctY = (relY / rect.height) * 100;
    setHoverZoom({ active: true, x: pctX, y: pctY, lensX: relX, lensY: relY });
  };

  return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 60, color: '#7e808c' }}>Loading product details...</div>;
  }

  if (!data || !data.product) {
    const handleStageMove = (e) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const pctX = (relX / rect.width) * 100;
    const pctY = (relY / rect.height) * 100;
    setHoverZoom({ active: true, x: pctX, y: pctY, lensX: relX, lensY: relY });
  };

  return (
      <div className="container" style={{ padding: '60px 16px', textAlign: 'center' }}>
        <h2>Product Not Found</h2>
        <Link to="/home" className="btn-solid-brand" style={{ marginTop: 16, padding: '0 24px' }}>
          Back to Shopping
        </Link>
      </div>
    );
  }

  const { product, category, reviews, related } = data;
  const liked = isWishlisted(product.id);
  const gallery = product.images?.length > 0 ? product.images : [product.image];
  const showSizeChart = ['jackets', 'combo-pairs', 'women-fashion'].includes(product.category_slug);

  const handleAdd = (goToCart) => {
    addToCart(product, {
      size: selectedSize,
      color: selectedColor,
      trouserSize: selectedTrouser,
      openDrawer: !goToCart,
    });
    if (goToCart) navigate('/cart');
  };

  const handleVote = async (reviewId, helpful) => {
    try {
      const res = await fetch(`/api/store/reviews/${reviewId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ helpful }),
      });
      if (!res.ok) return;
      const { review } = await res.json();
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === reviewId ? review : r)),
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/store/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not submit review', 'error');
      } else {
        setData((prev) => ({
          ...prev,
          reviews: [json.review, ...prev.reviews],
          product: { ...prev.product, review_count: (prev.product.review_count || 0) + 1 },
        }));
        setReviewForm({ author_name: '', rating: 5, title: '', body: '' });
        showToast('Thank you! Your review has been posted.');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStageMove = (e) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const relY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const pctX = (relX / rect.width) * 100;
    const pctY = (relY / rect.height) * 100;
    setHoverZoom({ active: true, x: pctX, y: pctY, lensX: relX, lensY: relY });
  };

  return (
    <div>
      <header className="sub-header">
        <div className="sub-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
              <ChevronLeft size={22} />
            </button>
            <Link to="/home" className="brand-wordmark" style={{ fontSize: 22 }}>
              {settings.store_name || 'shopbazaar'}
            </Link>
          </div>
          <div className="header-actions">
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={20} color="#ED3843" fill={wishlist.length > 0 ? '#ED3843' : 'none'} />
            </Link>
            <button type="button" className="icon-btn" onClick={() => setCartDrawerOpen(true)} aria-label="Cart">
              <ShoppingCart size={20} color="#570D48" />
              <span className="cart-badge">{cartTotals.totalItems}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="pdp-shell">
        <div className="pdp-grid" style={{ position: 'relative' }}>
          {/* Left Gallery with Hover Magnifier */}
          <div className="pdp-gallery-card">
            <button
              type="button"
              className={`wishlist-float-btn ${liked ? 'active' : ''}`}
              onClick={() => toggleWishlist(product)}
              aria-label="Toggle wishlist"
            >
              <Heart size={18} fill={liked ? '#ed3843' : 'none'} />
            </button>
            <button
              type="button"
              className="wishlist-float-btn"
              style={{ top: 50 }}
              onClick={() => setZoomImage(activeImage || product.image)}
              aria-label="Zoom image"
            >
              <ZoomIn size={18} />
            </button>

            <div
              ref={stageRef}
              className={`pdp-zoom-stage ${hoverZoom.active ? 'zooming' : ''}`}
              onMouseEnter={handleStageMove}
              onMouseMove={handleStageMove}
              onMouseLeave={() => setHoverZoom((prev) => ({ ...prev, active: false }))}
              onClick={() => setZoomImage(activeImage || product.image)}
            >
              <img
                src={activeImage || product.image}
                alt={product.title}
                className="pdp-main-img"
                style={
                  hoverZoom.active
                    ? { '--zoom-x': `${hoverZoom.x}%`, '--zoom-y': `${hoverZoom.y}%` }
                    : undefined
                }
              />
              {hoverZoom.active && (
                <div
                  className="pdp-zoom-lens"
                  style={{ left: hoverZoom.lensX, top: hoverZoom.lensY }}
                />
              )}
              {!hoverZoom.active && (
                <span className="pdp-zoom-hint">Hover to zoom</span>
              )}
            </div>

            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#535766', marginTop: 10 }}>
              {gallery.length} Product Image{gallery.length > 1 ? 's' : ''} &amp; Styles
            </div>
            <div className="pdp-thumbs">
              {gallery.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`${product.title} ${i + 1}`}
                  className={`pdp-thumb ${activeImage === img ? 'active' : ''}`}
                  onClick={() => setActiveImage(img)}
                  onMouseEnter={() => setActiveImage(img)}
                />
              ))}
            </div>
          </div>

          {/* Right Product Info + Floating Desktop Zoom Preview Pane */}
          <div style={{ position: 'relative' }}>
            {hoverZoom.active && (
              <div
                className="pdp-zoom-preview"
                aria-hidden="true"
                style={{
                  backgroundImage: `url("${activeImage || product.image}")`,
                  backgroundPosition: `${hoverZoom.x}% ${hoverZoom.y}%`,
                }}
              />
            )}
            <div className="pdp-card">
              <h1 className="pdp-title">{product.title}</h1>
              <div className="pdp-price-bar">
                <span className="pdp-price">₹{Number(product.price).toFixed(2)}</span>
                {product.mrp > product.price && (
                  <>
                    <span className="price-mrp" style={{ fontSize: 16 }}>
                      ₹{Number(product.mrp).toFixed(2)}
                    </span>
                    <span className="price-off" style={{ fontSize: 16 }}>
                      {product.discount_pct}% off
                    </span>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="free-del-pill">Free Delivery</span>
                  <span className="rating-pill">
                    {Number(product.rating).toFixed(1)} <Star size={11} fill="#fff" />
                  </span>
                  <span className="rating-count">({product.review_count} ratings)</span>
                </div>
                <span className="trusted-pill" style={{ padding: '5px 12px', fontSize: 12.5 }}>
                  <BadgeCheck size={14} /> Verified Trusted
                </span>
              </div>
            </div>

            {/* Variants */}
            <div className="pdp-card">
              {product.colors?.length > 0 && product.colors[0] !== 'Default' && (
                <div style={{ marginBottom: 16 }}>
                  <div className="variant-group-title">
                    Select Color: <span style={{ color: '#9f2089' }}>{selectedColor}</span>
                  </div>
                  <div className="variant-options">
                    {product.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`variant-btn ${selectedColor === c ? 'active' : ''}`}
                        onClick={() => setSelectedColor(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.sizes?.length > 0 && (
                <div style={{ marginBottom: product.trouser_sizes?.length > 0 ? 16 : 0 }}>
                  <div className="variant-group-title">Select Size</div>
                  <div className="variant-options">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`variant-btn ${selectedSize === s ? 'active' : ''}`}
                        onClick={() => setSelectedSize(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.trouser_sizes?.length > 0 && (
                <div>
                  <div className="variant-group-title">Select Trouser Size</div>
                  <div className="variant-options">
                    {product.trouser_sizes.map((ts) => (
                      <button
                        key={ts}
                        type="button"
                        className={`variant-btn ${selectedTrouser === ts ? 'active' : ''}`}
                        onClick={() => setSelectedTrouser(ts)}
                      >
                        {ts}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Seller Card */}
            <div className="pdp-card">
              <Link to={`/category/${product.category_slug}`} className="seller-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="seller-avatar">
                    {(product.seller_name || settings.seller_name || 'S').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: '#7e808c' }}>Sold by</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#9f2089' }}>
                      {product.seller_name || settings.seller_name}
                    </div>
                    <span className="rating-pill" style={{ marginTop: 4 }}>
                      4.4 <Star size={11} fill="#fff" />
                    </span>
                  </div>
                </div>
                <span style={{ color: '#9f2089', fontWeight: 700, fontSize: 13 }}>View Store ›</span>
              </Link>
            </div>
          </div>
        </div>

        {/* THE STYLE EDIT — Product Description */}
        <section className="style-edit-card" style={{ marginTop: 18 }}>
          <div className="style-edit-head">
            <div className="style-edit-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#9f2089' }}>
                THE STYLE EDIT
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Product Description</h2>
            </div>
          </div>

          <p style={{ fontSize: 14.5, color: '#353543', lineHeight: 1.6 }}>{product.description}</p>

          <div className="highlight-callout">
            <strong style={{ color: '#9f2089' }}>Perfect for:</strong> Everyday styling, gifting, and value-packed
            daily comfort with 7-day hassle-free returns and free standard shipping.
          </div>

          {product.highlights?.length > 0 && (
            <ul className="highlight-list">
              {product.highlights.map((h, i) => (
                <li key={i}>
                  <CheckCircle2 size={17} color="#9f2089" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Size Chart for Apparel */}
        {showSizeChart && (
          <section className="pdp-card">
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#9f2089' }}>
              CHOOSE WITH CONFIDENCE
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Size Chart</h2>
            <table className="size-table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chest (in)</th>
                  <th>Waist (in)</th>
                  <th>Length (in)</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_CHART.map((row) => (
                  <tr key={row.size}>
                    <td><strong>{row.size}</strong></td>
                    <td>{row.chest}</td>
                    <td>{row.waist}</td>
                    <td>{row.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Product Ratings & Reviews */}
        <section className="pdp-card">
          <h2 style={{ fontSize: 19, fontWeight: 800, color: '#111827', marginBottom: 10 }}>
            Product Ratings &amp; Reviews
          </h2>

          <div className="rating-summary-box">
            <div>
              <div className="rating-big-score">
                <span>{Number(product.rating).toFixed(1)}</span>
                <Star size={24} fill="#038d63" color="#038d63" />
              </div>
              <div className="rating-big-sub">
                {Number(product.review_count || 0).toLocaleString('en-IN')} Ratings,
                <br />
                {reviews.length} Reviews
              </div>
            </div>

            <div className="rating-bars-list">
              {buildRatingBreakdown(product, reviews).map((row) => (
                <div key={row.label} className="rating-bar-row">
                  <span className="rating-bar-label">{row.label}</span>
                  <div className="rating-bar-track">
                    <div
                      className="rating-bar-fill"
                      style={{ width: `${Math.max(4, row.pct)}%`, background: row.color }}
                    />
                  </div>
                  <span className="rating-bar-count">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          {reviews.map((rev) => (
            <article key={rev.id} className="review-card">
              <div className="review-author-row">
                <div className="review-avatar" style={{ background: getAvatarColor(rev.author_name) }}>
                  {getInitials(rev.author_name)}
                </div>
                <div className="review-author-name">{rev.author_name}</div>
              </div>

              <div className="review-stars-title">
                <div className="review-stars-inline" aria-label={`${rev.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={14}
                      fill={n <= rev.rating ? '#038d63' : '#e5e7eb'}
                      color={n <= rev.rating ? '#038d63' : '#d1d5db'}
                    />
                  ))}
                </div>
                <span className="review-headline">{rev.title}</span>
              </div>

              <p className="review-body-text">{rev.body}</p>

              {Array.isArray(rev.photos) && rev.photos.length > 0 && (
                <div>
                  <div className="review-photos-label">Product photos</div>
                  <div className="review-photos-row">
                    {rev.photos.map((photo, idx) => (
                      <img
                        key={idx}
                        src={photo}
                        alt={`Review photo ${idx + 1}`}
                        className="review-photo-thumb"
                        onClick={() => setZoomImage(photo)}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="review-helpful-row">
                <span>Helpful?</span>
                <button type="button" className="helpful-pill-btn" onClick={() => handleVote(rev.id, true)}>
                  Yes ({rev.helpful_yes})
                </button>
                <button type="button" className="helpful-pill-btn" onClick={() => handleVote(rev.id, false)}>
                  No {rev.helpful_no > 0 ? `(${rev.helpful_no})` : ''}
                </button>
              </div>
            </article>
          ))}

          {/* Write Review Form */}
          <form onSubmit={handleReviewSubmit} style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #ececf2' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Write a Review</h3>
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Your Name</label>
                <input
                  className="field-input"
                  required
                  value={reviewForm.author_name}
                  onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                  placeholder="e.g. Pooja Sharma"
                />
              </div>
              <div className="field-group">
                <label className="field-label">Rating</label>
                <select
                  className="field-select"
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Average</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Headline</label>
              <input
                className="field-input"
                required
                value={reviewForm.title}
                onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                placeholder="Superb Quality & Fitting"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Your Review</label>
              <textarea
                className="field-textarea"
                rows={3}
                required
                value={reviewForm.body}
                onChange={(e) => setReviewForm({ ...reviewForm, body: e.target.value })}
                placeholder="Share what you liked about fit, quality, or packaging..."
              />
            </div>
            <button type="submit" className="btn-outline-brand" style={{ padding: '0 20px', height: 40 }} disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Post Review'}
            </button>
          </form>
        </section>

        {/* Related Products */}
        {related?.length > 0 && (
          <section style={{ marginTop: 22 }}>
            <div className="section-header">
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#9f2089' }}>
                  CURATED FOR YOU
                </div>
                <h2 className="section-title">More {category?.name || 'Products'} You&apos;ll Love</h2>
              </div>
            </div>
            <div className="product-grid">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Sticky Bottom Action Bar */}
      <div className="pdp-sticky-bar">
        <div className="pdp-sticky-inner">
          <button type="button" className="btn-outline-brand" onClick={() => handleAdd(false)}>
            <ShoppingCart size={18} /> Add to Cart
          </button>
          <button type="button" className="btn-solid-brand" onClick={() => handleAdd(true)}>
            <Play size={16} fill="#ffffff" /> Buy Now
          </button>
        </div>
      </div>

      {/* Image Zoom Lightbox */}
      {zoomImage && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setZoomImage(null)}
          style={{ cursor: 'zoom-out' }}
        >
          <div style={{ position: 'relative', maxWidth: 680, width: '100%' }}>
            <button
              type="button"
              className="wishlist-float-btn"
              onClick={() => setZoomImage(null)}
              style={{ top: 12, right: 12 }}
            >
              <X size={20} />
            </button>
            <img
              src={zoomImage}
              alt={product.title}
              style={{ width: '100%', borderRadius: 16, background: '#ffffff', padding: 12 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
