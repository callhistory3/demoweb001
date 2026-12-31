import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Banknote,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import CheckoutStepper from '../components/CheckoutStepper';

function GPayLogo() {
  return (
    <svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true">
      <path d="M19.8 11.4l4.4-4.4a4.2 4.2 0 016 0l3.2 3.2a4.2 4.2 0 010 6l-7.2 7.2a4.2 4.2 0 01-6 0l-.4-.4" fill="none" stroke="#4285F4" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M20.2 28.6l-4.4 4.4a4.2 4.2 0 01-6 0l-3.2-3.2a4.2 4.2 0 010-6l7.2-7.2a4.2 4.2 0 016 0l.4.4" fill="none" stroke="#34A853" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M14.2 14.2l4.4-4.4a4.2 4.2 0 016 0l1.6 1.6" fill="none" stroke="#EA4335" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M25.8 25.8l-4.4 4.4a4.2 4.2 0 01-6 0l-1.6-1.6" fill="none" stroke="#FBBC05" strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  );
}

function PhonePeLogo() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#5f259f" />
      <text
        x="20"
        y="26.5"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Arial, sans-serif"
        fontSize="19"
        fontWeight="700"
      >
        पे
      </text>
    </svg>
  );
}

function PaytmLogo() {
  return (
    <svg viewBox="0 0 64 26" width="32" height="18" aria-hidden="true">
      <text x="2" y="19" fill="#002970" fontFamily="Arial, sans-serif" fontSize="16" fontWeight="900">
        Pay
      </text>
      <text x="31" y="19" fill="#00baf2" fontFamily="Arial, sans-serif" fontSize="16" fontWeight="900">
        tm
      </text>
    </svg>
  );
}

function OtherUpiLogo() {
  return (
    <svg viewBox="0 0 44 26" width="32" height="18" aria-hidden="true">
      <rect x="1" y="2" width="42" height="22" rx="5" fill="#eef2ff" stroke="#3f51d4" strokeWidth="1.5" />
      <text x="22" y="17.5" textAnchor="middle" fill="#3f51d4" fontFamily="Arial, sans-serif" fontSize="11.5" fontWeight="800">
        UPI
      </text>
    </svg>
  );
}

const ALL_UPI_APPS = [
  { id: 'gpay', settingKey: 'upi_show_gpay', name: 'G Pay', fullName: 'Google Pay', Logo: GPayLogo, scheme: 'tez://upi/pay' },
  { id: 'phonepe', settingKey: 'upi_show_phonepe', name: 'PhonePe', fullName: 'PhonePe', Logo: PhonePeLogo, scheme: 'phonepe://pay' },
  { id: 'paytm', settingKey: 'upi_show_paytm', name: 'Paytm', fullName: 'Paytm', Logo: PaytmLogo, scheme: 'paytmmp://pay' },
  { id: 'other', settingKey: 'upi_show_other', name: 'Other UPI Apps', fullName: 'UPI App', Logo: OtherUpiLogo, scheme: 'upi://pay' },
];

const TARGET_META = {
  gpay: { id: 'gpay', fullName: 'Google Pay', scheme: 'tez://upi/pay', pkg: 'com.google.android.apps.nbu.paisa.user' },
  phonepe: { id: 'phonepe', fullName: 'PhonePe', scheme: 'phonepe://pay', pkg: 'com.phonepe.app' },
  paytm: { id: 'paytm', fullName: 'Paytm', scheme: 'paytmmp://pay', pkg: 'net.one97.paytm' },
  generic: { id: 'generic', fullName: 'UPI App', scheme: 'upi://pay', pkg: '' },
};

function resolveTargetAppId(selectedAppId, settings) {
  const mode = settings.upi_redirect_mode || 'user_choice';
  if (mode !== 'user_choice' && TARGET_META[mode]) {
    return mode;
  }
  if (selectedAppId === 'other') {
    const fallback = settings.upi_other_target || 'generic';
    return TARGET_META[fallback] ? fallback : 'generic';
  }
  return TARGET_META[selectedAppId] ? selectedAppId : 'generic';
}

function buildDirectPaymentUrl({ targetAppId, upiId, payeeName, amount, orderCode }) {
  const params = new URLSearchParams({
    pa: upiId || 'shopbazaar@upi',
    pn: payeeName || 'ShopBazaar',
    am: Number(amount).toFixed(2),
    cu: 'INR',
    tr: orderCode,
    tn: `Order ${orderCode}`,
  });
  const query = params.toString();
  const target = TARGET_META[targetAppId] || TARGET_META.generic;
  const isAndroid = /Android/i.test(navigator.userAgent || '');

  if (isAndroid && target.pkg) {
    return {
      url: `intent://pay?${query}#Intent;scheme=upi;package=${target.pkg};end`,
      target,
    };
  }
  return {
    url: `${target.scheme}?${query}`,
    target,
  };
}

export default function PaymentPage() {
  const {
    settings,
    cart,
    cartTotals,
    savedAddress,
    deliveryOption,
    appliedCoupon,
    profile,
    clearCart,
    recordOrderCode,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const visibleUpiApps = useMemo(() => {
    const filtered = ALL_UPI_APPS.filter((a) => String(settings[a.settingKey] ?? '1') === '1');
    return filtered.length > 0 ? filtered : [ALL_UPI_APPS[1]];
  }, [settings]);

  const codEnabled = String(settings.enable_cod || '0') === '1';

  const [paymentMethod, setPaymentMethod] = useState(() => settings.upi_default_app || 'phonepe');
  const [upiExpanded, setUpiExpanded] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Sync selected app with admin settings
  useEffect(() => {
    if (paymentMethod === 'cod' && codEnabled) return;
    const isStillVisible = visibleUpiApps.some((a) => a.id === paymentMethod);
    if (!isStillVisible) {
      const def = settings.upi_default_app;
      const defaultVisible = visibleUpiApps.find((a) => a.id === def);
      setPaymentMethod(defaultVisible ? defaultVisible.id : visibleUpiApps[0].id);
    }
  }, [visibleUpiApps, settings.upi_default_app, codEnabled, paymentMethod]);

  const isUpiMethod = paymentMethod !== 'cod';
  const onlineDiscount = useMemo(() => {
    const cfg = Number(settings.upi_online_discount || 0);
    if (!isUpiMethod || cfg <= 0) return 0;
    return Math.min(cfg, Math.max(0, cartTotals.subtotal - cartTotals.comboDiscount - cartTotals.couponDiscount));
  }, [isUpiMethod, settings.upi_online_discount, cartTotals]);

  const finalPayable = Math.max(
    1,
    Math.round((cartTotals.orderTotal - onlineDiscount) * 100) / 100
  );

  const merchantUpiId = settings.upi_id || 'shopbazaar@upi';
  const merchantPayeeName = settings.upi_payee_name || settings.store_display_name || 'ShopBazaar';
  const upiHeadingNames = visibleUpiApps.map((a) => a.name.replace(' Apps', '')).join('/');

  if (cart.length === 0) {
    return (
      <div className="container" style={{ padding: '60px 16px', textAlign: 'center' }}>
        <h2>No items to pay for</h2>
        <button
          type="button"
          className="btn-solid-brand"
          style={{ marginTop: 14, padding: '0 24px' }}
          onClick={() => navigate('/home')}
        >
          Return to Store
        </button>
      </div>
    );
  }

  const handlePayNow = async () => {
    setError('');
    if (!savedAddress?.fullName || !savedAddress?.phone) {
      navigate('/address');
      return;
    }
    setPlacing(true);
    try {
      const targetAppId = paymentMethod === 'cod' ? 'cod' : resolveTargetAppId(paymentMethod, settings);

      const res = await fetch('/api/store/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((i) => ({
            productId: i.productId,
            qty: i.qty,
            size: i.size,
            color: i.color,
            trouserSize: i.trouserSize,
          })),
          address: savedAddress,
          deliveryOption,
          couponCode: appliedCoupon?.code || '',
          paymentMethod: targetAppId === 'generic' ? 'upi' : targetAppId,
          email: profile.email || '',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not initiate payment');
        return;
      }

      const order = json.order;
      recordOrderCode(order.order_code);

      if (paymentMethod === 'cod') {
        clearCart();
        showToast('Order placed with Cash on Delivery!');
        navigate(`/summary/${order.order_code}`);
        return;
      }

      const { url, target } = buildDirectPaymentUrl({
        targetAppId,
        upiId: merchantUpiId,
        payeeName: merchantPayeeName,
        amount: order.total,
        orderCode: order.order_code,
      });

      showToast(`Redirecting to ${target.fullName}...`);

      // When user returns from UPI app on mobile, take them straight to order summary
      const handleReturn = () => {
        if (document.visibilityState === 'visible') {
          document.removeEventListener('visibilitychange', handleReturn);
          clearCart();
          navigate(`/summary/${order.order_code}`);
        }
      };
      document.addEventListener('visibilitychange', handleReturn);

      // Directly redirect to the generated UPI payment URL (no modal/dialog)
      window.location.href = url;
    } catch {
      setError('Network error while creating order.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div>
      <header className="sub-header">
        <div className="sub-header-inner">
          <div className="sub-header-title">
            <button type="button" className="icon-btn" onClick={() => navigate('/address')} aria-label="Back">
              <ChevronLeft size={22} />
            </button>
            <span>PAYMENT</span>
          </div>
        </div>
      </header>

      <main className="pay-page-wrap">
        <CheckoutStepper activeStep={3} />

        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '10px 14px',
              borderRadius: 10,
              marginBottom: 14,
              fontSize: 13.5,
            }}
          >
            {error}
          </div>
        )}

        {/* Section heading + 100% SAFE PAYMENTS */}
        <div className="pay-header-row">
          <h1 style={{ fontSize: 17, fontWeight: 800, color: '#111827' }}>Select Payment Method</h1>
          <div className="pay-safe-pill">
            <ShieldCheck size={18} color="#7c93e6" />
            <span>
              100% SAFE
              <br />
              PAYMENTS
            </span>
          </div>
        </div>

        {/* Extra Online Discount Offer Banner */}
        {Number(settings.upi_online_discount || 0) > 0 && (
          <div className="pay-offer-strip">
            <span className="pay-offer-badge">%</span>
            <span>Pay online &amp; get EXTRA ₹{Number(settings.upi_online_discount)} off</span>
          </div>
        )}

        {/* PAY ONLINE Divider */}
        <div className="pay-divider-label">PAY ONLINE</div>

        {/* UPI Accordion Card (Admin Controlled Apps) */}
        <div className="upi-group-card">
          <button
            type="button"
            className="upi-group-head"
            onClick={() => setUpiExpanded((v) => !v)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="upi-tag-pill">UPI</span>
              <span style={{ fontSize: 14.5, fontWeight: 600, color: '#1f2937' }}>
                UPI ({upiHeadingNames})
              </span>
            </div>
            {upiExpanded ? <ChevronUp size={18} color="#6b7280" /> : <ChevronDown size={18} color="#6b7280" />}
          </button>

          {upiExpanded && (
            <div className="upi-app-list">
              {visibleUpiApps.map((app) => {
                const active = paymentMethod === app.id;
                const Logo = app.Logo;
                return (
                  <label
                    key={app.id}
                    className={`upi-app-row ${active ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(app.id)}
                  >
                    <input
                      type="radio"
                      name="payment_app"
                      value={app.id}
                      checked={active}
                      onChange={() => setPaymentMethod(app.id)}
                      style={{ display: 'none' }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span className="upi-radio-outer">
                        {active && <span className="upi-radio-inner" />}
                      </span>
                      <span className="upi-app-label">{app.name}</span>
                    </div>
                    <span className="upi-logo-tile">
                      <Logo />
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Optional Cash on Delivery (if enabled in Admin Settings) */}
        {codEnabled && (
          <>
            <div className="pay-divider-label">PAY ON DELIVERY</div>
            <div className="upi-group-card">
              <label
                className={`upi-app-row ${paymentMethod === 'cod' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('cod')}
              >
                <input
                  type="radio"
                  name="payment_app"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  style={{ display: 'none' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span className="upi-radio-outer">
                    {paymentMethod === 'cod' && <span className="upi-radio-inner" />}
                  </span>
                  <div>
                    <div className="upi-app-label">Cash on Delivery (COD)</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>Pay cash or UPI when order arrives</div>
                  </div>
                </div>
                <span className="upi-logo-tile">
                  <Banknote size={20} color="#038d63" />
                </span>
              </label>
            </div>
          </>
        )}

        {/* Price Breakdown matching reference */}
        <div className="pay-price-box" id="pay-price-details">
          <div className="summary-row">
            <span>Shipping:</span>
            <strong style={{ color: '#111827' }}>
              {cartTotals.shippingFee === 0 ? 'FREE' : `₹${cartTotals.shippingFee.toFixed(2)}`}
            </strong>
          </div>
          <div className="summary-row">
            <span>Total Product Price:</span>
            <strong style={{ color: '#111827' }}>₹{cartTotals.subtotal.toFixed(2)}</strong>
          </div>
          {cartTotals.comboDiscount > 0 && (
            <div className="summary-row" style={{ color: '#038d63', fontWeight: 600 }}>
              <span>Combo Savings ({cartTotals.comboPct}%):</span>
              <span>− ₹{cartTotals.comboDiscount.toFixed(2)}</span>
            </div>
          )}
          {cartTotals.couponDiscount > 0 && (
            <div className="summary-row" style={{ color: '#038d63', fontWeight: 600 }}>
              <span>Coupon ({appliedCoupon?.code}):</span>
              <span>− ₹{cartTotals.couponDiscount.toFixed(2)}</span>
            </div>
          )}
          {onlineDiscount > 0 && (
            <div className="summary-row" style={{ color: '#038d63', fontWeight: 600 }}>
              <span>Online UPI Extra Offer:</span>
              <span>− ₹{onlineDiscount.toFixed(2)}</span>
            </div>
          )}
          <div className="summary-row total" style={{ borderTopStyle: 'solid', paddingTop: 12, marginTop: 10 }}>
            <span>Order Total :</span>
            <span>₹{finalPayable.toFixed(2)}</span>
          </div>
        </div>

        {/* Sticky Bottom PayNow Bar */}
        <div className="checkout-sticky-bar">
          <div className="pay-sticky-inner">
            <div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>₹{finalPayable.toFixed(2)}</div>
              <a href="#pay-price-details" style={{ fontSize: 11.5, fontWeight: 700, color: '#9f2089' }}>
                VIEW PRICE DETAILS
              </a>
            </div>
            <button
              type="button"
              className="pay-now-btn"
              disabled={placing}
              onClick={handlePayNow}
            >
              {placing ? 'Redirecting...' : 'PayNow'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
