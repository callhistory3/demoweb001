import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function CartDrawer() {
  const {
    cart,
    cartTotals,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCartDrawerOpen(false);
      }}
    >
      <aside className="cart-drawer" aria-label="Shopping Cart Drawer">
        <div className="cart-drawer-head">
          <h3>Your Cart ({cartTotals.totalItems})</h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close Cart"
            onClick={() => setCartDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="cart-drawer-body">
          {cart.length === 0 ? (
            <div className="empty-state" style={{ marginTop: 24 }}>
              <ShoppingBag size={42} color="#9f2089" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Your cart is empty</div>
              <div style={{ fontSize: 13, color: '#7e808c', marginBottom: 16 }}>
                Explore daily deals and add your favorites.
              </div>
              <button
                type="button"
                className="btn-solid-brand"
                style={{ width: '100%' }}
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/home');
                }}
              >
                Start Shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.key} className="drawer-item">
                <img src={item.image} alt={item.title} className="drawer-item-img" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        lineHeight: 1.3,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.title}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        color: '#8b8ba3',
                        fontSize: 16,
                      }}
                      aria-label="Remove item"
                    >
                      ×
                    </button>
                  </div>
                  <div style={{ marginTop: 4, display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <strong style={{ fontSize: 14.5 }}>₹{Number(item.price).toFixed(2)}</strong>
                    {item.mrp > item.price && (
                      <span className="price-mrp">₹{Number(item.mrp).toFixed(2)}</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#7e808c', marginTop: 2 }}>
                    Size: {item.size}
                    {item.trouserSize ? ` • Trouser: ${item.trouserSize}` : ''}
                    {item.color && item.color !== 'Default' ? ` • ${item.color}` : ''}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                    <div className="qty-stepper">
                      <button type="button" onClick={() => updateCartQty(item.key, -1)}>
                        −
                      </button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => updateCartQty(item.key, 1)}>
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-drawer-foot">
            <div className="combo-banner">
              {cartTotals.totalItems >= 2
                ? `🎉 ${cartTotals.comboPct}% Combo Savings Unlocked (Saved ₹${cartTotals.comboDiscount.toFixed(2)})`
                : `Add 1 more item to unlock ${cartTotals.comboPct}% extra combo savings`}
            </div>

            <div className="summary-row">
              <span>Cart Total:</span>
              <span>₹{cartTotals.subtotal.toFixed(2)}</span>
            </div>
            {cartTotals.comboDiscount > 0 && (
              <div className="summary-row" style={{ color: '#008b74', fontWeight: 600 }}>
                <span>Combo Discount ({cartTotals.comboPct}%):</span>
                <span>− ₹{cartTotals.comboDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Shipping:</span>
              <span>{cartTotals.shippingFee === 0 ? 'FREE' : `₹${cartTotals.shippingFee.toFixed(2)}`}</span>
            </div>
            <div className="summary-row total">
              <span>To Pay:</span>
              <span>₹{cartTotals.orderTotal.toFixed(2)}</span>
            </div>
            <div style={{ fontSize: 11, color: '#7e808c', marginBottom: 10 }}>
              Inclusive of all taxes
            </div>

            <button
              type="button"
              className="btn-solid-brand"
              style={{ width: '100%' }}
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('/cart');
              }}
            >
              Buy Now
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
