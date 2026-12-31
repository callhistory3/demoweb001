import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Trash2, ShieldCheck, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import CheckoutStepper from '../components/CheckoutStepper';

export default function CartPage() {
  const {
    settings,
    cart,
    cartTotals,
    updateCartQty,
    removeFromCart,
    deliveryOption,
    setDeliveryOption,
    appliedCoupon,
    setAppliedCoupon,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponMsg, setCouponMsg] = useState('');

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponMsg('');
    if (!couponInput.trim()) return;
    try {
      const res = await fetch('/api/store/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartTotals.subtotal }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponMsg(json.error || 'Invalid coupon');
      } else {
        setAppliedCoupon(json.coupon);
        setCouponMsg(`Applied ${json.coupon.code} — Saved ₹${json.coupon.discount}!`);
        showToast(`Coupon ${json.coupon.code} applied!`);
      }
    } catch {
      setCouponMsg('Could not validate coupon right now.');
    }
  };

  return (
    <div>
      <header className="sub-header">
        <div className="sub-header-inner">
          <div className="sub-header-title">
            <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
              <ChevronLeft size={22} />
            </button>
            <span>CART</span>
          </div>
          <Link to="/home" style={{ fontSize: 13, fontWeight: 700, color: '#9f2089' }}>
            + Add More
          </Link>
        </div>
      </header>

      <main className="checkout-shell">
        <CheckoutStepper activeStep={1} />

        {cart.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Your cart is empty</div>
            <p style={{ fontSize: 14, color: '#7e808c', marginBottom: 16 }}>
              Add jackets, combos, dry fruits, or smart gadgets to get started.
            </p>
            <Link to="/home" className="btn-solid-brand" style={{ padding: '0 26px' }}>
              Explore Products
            </Link>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="page-card">
              {cart.map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: '12px 0',
                    borderBottom: '1px solid #f0f0f5',
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{
                      width: 82,
                      height: 82,
                      objectFit: 'contain',
                      borderRadius: 10,
                      border: '1px solid #ececf2',
                      padding: 4,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <Link to={`/product/${item.slug}`} style={{ fontWeight: 700, fontSize: 15 }}>
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete item"
                        onClick={() => removeFromCart(item.key)}
                      >
                        <Trash2 size={17} color="#8b8ba3" />
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                      <strong style={{ fontSize: 16 }}>₹{Number(item.price).toFixed(0)}</strong>
                      {item.mrp > item.price && (
                        <span className="price-mrp">₹{Number(item.mrp).toFixed(0)}</span>
                      )}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginTop: 8,
                      }}
                    >
                      <span style={{ fontSize: 13, color: '#64748b' }}>
                        Size: {item.size}
                        {item.trouserSize ? ` • Trouser: ${item.trouserSize}` : ''} • Qty:{' '}
                        {String(item.qty).padStart(2, '0')}
                      </span>
                      <div className="qty-stepper">
                        <button type="button" onClick={() => updateCartQty(item.key, -1)}>
                          −
                        </button>
                        <span>{String(item.qty).padStart(2, '0')}</span>
                        <button type="button" onClick={() => updateCartQty(item.key, 1)}>
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Options */}
            <div className="page-card">
              <h2 style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 12 }}>Delivery Options</h2>

              <label className={`delivery-option ${deliveryOption === 'standard' ? 'active' : ''}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === 'standard'}
                    onChange={() => setDeliveryOption('standard')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Standard Delivery</div>
                    <div style={{ fontSize: 12.5, color: '#7e808c' }}>Delivery in 4 to 5 days</div>
                  </div>
                </div>
                <strong style={{ color: '#038d63' }}>FREE</strong>
              </label>

              <label className={`delivery-option ${deliveryOption === 'express' ? 'active' : ''}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === 'express'}
                    onChange={() => setDeliveryOption('express')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Next Day Delivery</div>
                    <div style={{ fontSize: 12.5, color: '#7e808c' }}>Fast priority delivery by tomorrow</div>
                  </div>
                </div>
                <strong>₹{cartTotals.expressFee}</strong>
              </label>
            </div>

            {/* Promo Coupon */}
            <div className="page-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14.5, marginBottom: 8 }}>
                <Tag size={16} color="#9f2089" /> Apply Coupon Code
              </div>
              <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="field-input"
                  style={{ minHeight: 42 }}
                  placeholder="Try WELCOME10 or SAVE100"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn-outline-brand" style={{ padding: '0 18px', height: 42 }}>
                  Apply
                </button>
              </form>
              {couponMsg && (
                <div style={{ marginTop: 6, fontSize: 12.5, fontWeight: 600, color: appliedCoupon ? '#008b74' : '#b91c1c' }}>
                  {couponMsg}
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="page-card" id="price-details">
              <div className="summary-row">
                <span>Shipping:</span>
                <span>{cartTotals.shippingFee === 0 ? 'FREE' : `₹${cartTotals.shippingFee.toFixed(2)}`}</span>
              </div>
              <div className="summary-row">
                <span>Total Product Price:</span>
                <span>₹{cartTotals.subtotal.toFixed(2)}</span>
              </div>
              {cartTotals.comboDiscount > 0 && (
                <div className="summary-row" style={{ color: '#008b74', fontWeight: 600 }}>
                  <span>Combo Offers applied ({cartTotals.comboPct}%):</span>
                  <span>− ₹{cartTotals.comboDiscount.toFixed(2)}</span>
                </div>
              )}
              {cartTotals.couponDiscount > 0 && (
                <div className="summary-row" style={{ color: '#008b74', fontWeight: 600 }}>
                  <span>Coupon ({appliedCoupon?.code}):</span>
                  <span>− ₹{cartTotals.couponDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="summary-row total">
                <span>Order Total:</span>
                <span>₹{cartTotals.orderTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Safe Trust Banner */}
            <div className="safe-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 12,
                    background: '#5b6cf0',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: '#3f51d4' }}>
                    {settings.store_display_name || 'ShopBazaar'} Safe
                  </div>
                  <div style={{ fontSize: 12.5, color: '#535766' }}>
                    100% Quality Checked • 7 Days Easy Returns • Safe Packaging
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Continue Bar */}
            <div className="checkout-sticky-bar">
              <div className="checkout-sticky-inner">
                <div>
                  <div style={{ fontSize: 19, fontWeight: 800 }}>₹{cartTotals.orderTotal.toFixed(2)}</div>
                  <a href="#price-details" style={{ fontSize: 11.5, fontWeight: 700, color: '#9f2089' }}>
                    VIEW PRICE DETAILS
                  </a>
                </div>
                <button
                  type="button"
                  className="btn-solid-brand"
                  style={{ minWidth: 200 }}
                  onClick={() => navigate('/address')}
                >
                  Continue
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
