import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch } from './adminApi';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch('/api/admin/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ color: '#6b7280' }}>Loading dashboard metrics...</div>;
  if (!data) return <div style={{ color: '#b91c1c' }}>Failed to load dashboard.</div>;

  const { stats, statusBreakdown, categoryBreakdown, recentOrders, lowStockProducts } = data;
  const maxCatCount = Math.max(1, ...categoryBreakdown.map((c) => c.product_count));

  return (
    <div>
      <div className="admin-card-head">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Store Overview</h1>
          <p style={{ fontSize: 13.5, color: '#6b7280' }}>Real-time performance, orders, and inventory snapshot</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/admin/products" className="admin-btn admin-btn-primary">
            + Manage Products
          </Link>
          <Link to="/admin/orders" className="admin-btn">
            View Orders
          </Link>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value" style={{ color: '#038d63' }}>₹{Number(stats.revenue).toLocaleString('en-IN')}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{stats.totalOrders}</div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{stats.pendingOrders} active / pending</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Products</div>
          <div className="kpi-value">{stats.activeProducts}</div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>Across {stats.totalCategories} categories</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Open Support Tickets</div>
          <div className="kpi-value" style={{ color: stats.openTickets > 0 ? '#b45309' : '#111827' }}>
            {stats.openTickets}
          </div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{stats.totalReviews} customer reviews</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18, marginBottom: 18 }}>
        {/* Order Status Summary */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Order Status Breakdown</h2>
          {statusBreakdown.length === 0 ? (
            <p style={{ fontSize: 13.5, color: '#6b7280' }}>No orders placed yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {statusBreakdown.map((row) => (
                <div key={row.status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`status-badge status-${row.status}`}>{row.status}</span>
                  <div style={{ fontSize: 13.5 }}>
                    <strong>{row.count}</strong> orders • ₹{Number(row.amount).toFixed(0)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category Catalog Distribution */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Catalog by Category</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {categoryBreakdown.slice(0, 7).map((cat) => (
              <div key={cat.slug}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 3 }}>
                  <span style={{ fontWeight: 600 }}>{cat.name}</span>
                  <span style={{ color: '#6b7280' }}>{cat.product_count} items</span>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(8, (cat.product_count / maxCatCount) * 100)}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #9f2089, #d63398)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="admin-card">
        <div className="admin-card-head">
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Recent Orders</h2>
          <Link to="/admin/orders" style={{ fontSize: 13, fontWeight: 700, color: '#9f2089' }}>
            Manage All Orders →
          </Link>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.order_code}</strong></td>
                  <td>
                    <div>{o.customer_name}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{o.phone}</div>
                  </td>
                  <td>{o.items.length} item(s)</td>
                  <td><strong>₹{Number(o.total).toFixed(2)}</strong></td>
                  <td>{o.payment_method.toUpperCase()} ({o.payment_status})</td>
                  <td><span className={`status-badge status-${o.status}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {lowStockProducts.length > 0 && (
        <div className="admin-card">
          <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Inventory Watchlist</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock Left</th>
                </tr>
              </thead>
              <tbody>
                {lowStockProducts.map((p) => (
                  <tr key={p.id}>
                    <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={p.image} alt="" style={{ width: 38, height: 38, objectFit: 'contain', borderRadius: 6, border: '1px solid #ececf2' }} />
                      <span style={{ fontWeight: 600 }}>{p.title}</span>
                    </td>
                    <td>{p.category_slug}</td>
                    <td>₹{p.price}</td>
                    <td><strong>{p.stock}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
