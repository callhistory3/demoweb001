import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star, BadgeCheck, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const navigate = useNavigate();
  const liked = isWishlisted(product.id);

  const handleQuickBuy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, { openDrawer: true });
  };

  return (
    <article className="product-card">
      <button
        type="button"
        className={`wishlist-float-btn ${liked ? 'active' : ''}`}
        aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist(product);
        }}
      >
        <Heart size={17} fill={liked ? '#ed3843' : 'none'} />
      </button>

      <Link to={`/product/${product.slug}`} className="product-card-img-wrap">
        <img
          src={product.image}
          alt={product.title}
          className="product-card-img"
          loading="lazy"
        />
      </Link>

      <div className="product-card-body">
        <Link to={`/product/${product.slug}`} className="product-card-title">
          {product.title}
        </Link>

        <div className="product-price-row">
          <span className="price-sell">₹{Number(product.price).toFixed(2)}</span>
          {product.mrp > product.price && (
            <>
              <span className="price-mrp">₹{Number(product.mrp).toFixed(2)}</span>
              <span className="price-off">{product.discount_pct}% off</span>
            </>
          )}
        </div>

        {product.special_offer_text && (
          <div className="special-offer-line">{product.special_offer_text}</div>
        )}
        {product.urgency_text && (
          <div className="urgency-line">{product.urgency_text}</div>
        )}

        <div className="free-delivery-text">Free Delivery</div>

        <div className="product-meta-row">
          <div className="rating-wrap">
            <span className="rating-pill">
              {Number(product.rating || 4.2).toFixed(1)} <Star size={11} fill="#fff" />
            </span>
            <span className="rating-count">({product.review_count || 120})</span>
          </div>
          {product.is_trusted !== false && (
            <span className="trusted-pill">
              <BadgeCheck size={12} /> Trusted
            </span>
          )}
        </div>

        <div className="card-buy-btn">
          <button
            type="button"
            onClick={handleQuickBuy}
            onDoubleClick={() => navigate(`/product/${product.slug}`)}
          >
            <ShoppingBag size={14} /> Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}
