import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Search, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

const ORDER_STEPS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

export default function OrderTrackingPage() {
  const { recentOrderCodes } = useStore();
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || recentOrderCodes[0] || '';

  const [query, setQuery] = useState(initialQ);
  const [orders, setOrders] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const runSearch = async (term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/store/orders/track?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQ) runSearch(initialQ);
  }, [initialQ]);

  return (
    <div className="store-shell">
      <Header />
      <main className="container" style={{ flex: 1, maxWidth: 820, padding: '20px 14px 36px' }}>
        <div className="page-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <Package size={22} color="#9f2089" />
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Order Tracking</h1>
          </div>
          <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 14 }}>
            Enter your Order ID (try <strong>ORD-2026-1001</strong>) or 10-digit Mobile Number (try{' '}
            <strong>9876543210</strong>) to check live status.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(query);
            }}
            style={{ display: 'flex', gap: 8 }}
          >
            <input
              className="field-input"
              placeholder="e.g. ORD-2026-1001 or 9876543210"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn-solid-brand" style={{ padding: '0 20px', whiteSpace: 'nowrap' }}>
              <Search size={16} /> Check Status
            </button>
          </form>

          {recentOrderCodes.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#7e808c' }}>Recent orders:</span>
              {recentOrderCodes.map((code) => (
                <button
                  key={code}
                  type="button"
                  className="filter-chip"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => {
                    setQuery(code);
                    runSearch(code);
                  }}
                >
                  {code}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 30, color: '#7e808c' }}>Looking up orders...</div>
        ) : searched && orders.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No matching orders found</div>
            <p style={{ fontSize: 13.5, color: '#7e808c', marginBottom: 14 }}>
              Double-check your Order ID or mobile number, or reach out to our support team.
            </p>
            <Link to="/help" className="btn-outline-brand" style={{ padding: '0 20px', height: 40 }}>
              Contact Support
            </Link>
          </div>
        ) : (
          orders.map((order) => {
            const stepIdx = ORDER_STEPS.indexOf(order.status);
            return (
              <article key={order.id} className="page-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{order.order_code}</div>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      Placed on {new Date(order.created_at + 'Z').toLocaleDateString()} • {order.customer_name}
                    </div>
                  </div>
                  <span className={`status-badge status-${order.status}`}>{order.status}</span>
                </div>

                {order.status !== 'Cancelled' && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: 6,
                      margin: '14px 0 18px',
                      padding: '12px 8px',
                      background: '#faf8fb',
                      borderRadius: 10,
                    }}
                  >
                    {ORDER_STEPS.map((st, i) => {
                      const done = i <= stepIdx;
                      return (
                        <div key={st} style={{ textAlign: 'center' }}>
                          <CheckCircle2
                            size={18}
                            color={done ? '#038d63' : '#cbd5e1'}
                            style={{ margin: '0 auto 4px' }}
                          />
                          <div style={{ fontSize: 11, fontWeight: done ? 700 : 500, color: done ? '#111827' : '#94a3b8' }}>
                            {st}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {order.items.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, padding: '8px 0', borderTop: '1px solid #f0f0f5' }}>
                    <img
                      src={item.image}
                      alt={item.title}
                      style={{ width: 52, height: 52, objectFit: 'contain', borderRadius: 6, border: '1px solid #ececf2' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Qty: {item.qty} {item.size ? `• Size: ${item.size}` : ''}
                      </div>
                    </div>
                    <strong>₹{(item.price * item.qty).toFixed(2)}</strong>
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: '1px dashed #e2e4ec', fontSize: 14 }}>
                  <span style={{ color: '#64748b' }}>Payment: {order.payment_status}</span>
                  <strong>Total: ₹{Number(order.total).toFixed(2)}</strong>
                </div>
              </article>
            );
          })
        )}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
