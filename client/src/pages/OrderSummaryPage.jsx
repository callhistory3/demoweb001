import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, MapPin, ArrowRight } from 'lucide-react';
import CheckoutStepper from '../components/CheckoutStepper';

export default function OrderSummaryPage() {
  const { orderCode } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/store/orders/${encodeURIComponent(orderCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setOrder(data?.order || null))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [orderCode]);

  return (
    <div>
      <header className="sub-header">
        <div className="sub-header-inner">
          <div className="sub-header-title">ORDER SUMMARY</div>
          <Link to="/home" style={{ fontSize: 13.5, fontWeight: 700, color: '#9f2089' }}>
            Home
          </Link>
        </div>
      </header>

      <main className="checkout-shell">
        <CheckoutStepper activeStep={4} />

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#7e808c' }}>Loading order confirmation...</div>
        ) : !order ? (
          <div className="empty-state">
            <h2>Order not found</h2>
            <Link to="/order" className="btn-solid-brand" style={{ marginTop: 14, padding: '0 24px' }}>
              Track Another Order
            </Link>
          </div>
        ) : (
          <>
            <div className="page-card" style={{ textAlign: 'center', background: '#f5fdf9', borderColor: '#bbf7d0' }}>
              <CheckCircle2 size={48} color="#038d63" style={{ margin: '0 auto 10px' }} />
              <h1 style={{ fontSize: 22, fontWeight: 800, color: '#065f46' }}>Order Confirmed!</h1>
              <p style={{ fontSize: 14, color: '#374151', marginTop: 4 }}>
                Thank you, <strong>{order.customer_name}</strong>. Your order has been placed and recorded.
              </p>
              <div
                style={{
                  display: 'inline-block',
                  marginTop: 12,
                  padding: '6px 16px',
                  borderRadius: 999,
                  background: '#ffffff',
                  border: '1px solid #86efac',
                  fontWeight: 800,
                  color: '#065f46',
                  fontSize: 14,
                }}
              >
                Order ID: {order.order_code}
              </div>
            </div>

            <div className="page-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Package size={18} color="#9f2089" />
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>Ordered Items</h2>
              </div>
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    gap: 12,
                    padding: '10px 0',
                    borderBottom: '1px solid #f0f0f5',
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{ width: 62, height: 62, objectFit: 'contain', border: '1px solid #ececf2', borderRadius: 8 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      Qty: {item.qty} {item.size ? `• Size: ${item.size}` : ''}
                    </div>
                  </div>
                  <strong>₹{(item.price * item.qty).toFixed(2)}</strong>
                </div>
              ))}
              <div className="summary-row total" style={{ marginTop: 12 }}>
                <span>Total Amount ({order.payment_method.toUpperCase()}):</span>
                <span>₹{Number(order.total).toFixed(2)}</span>
              </div>
            </div>

            <div className="page-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <MapPin size={18} color="#3f51d4" />
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>Shipping Details</h2>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{order.address.fullName}</div>
              <div style={{ fontSize: 13.5, color: '#535766' }}>
                {order.address.house}, {order.address.area}, {order.address.city}, {order.address.state} —{' '}
                {order.address.pincode}
              </div>
              <div style={{ fontSize: 13, color: '#7e808c', marginTop: 4 }}>
                Mobile: {order.phone} • Delivery:{' '}
                {order.delivery_option === 'express' ? 'Next Day Express' : 'Standard (4–5 days)'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Link to={`/order?q=${encodeURIComponent(order.order_code)}`} className="btn-outline-brand">
                Track Order
              </Link>
              <Link to="/home" className="btn-solid-brand">
                Continue Shopping <ArrowRight size={16} />
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
