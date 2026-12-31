import React, { useEffect, useState } from 'react';
import { Eye, Trash2, X } from 'lucide-react';
import { adminFetch } from './adminApi';
import { useStore } from '../../context/StoreContext';

const STATUSES = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    const res = await adminFetch(`/api/admin/orders?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(search)}`);
    setOrders(res.orders || []);
  };

  useEffect(() => { load(); }, [statusFilter]);

  const updateOrderStatus = async (orderId, updates) => {
    try {
      const res = await adminFetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selected && selected.id === orderId) setSelected(res.order);
      showToast('Order updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteOrder = async (order) => {
    if (!window.confirm(`Delete order ${order.order_code}?`)) return;
    await adminFetch(`/api/admin/orders/${order.id}`, { method: 'DELETE' });
    showToast('Order deleted');
    if (selected?.id === order.id) setSelected(null);
    load();
  };

  return (
    <div>
      <div className="admin-card-head">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Orders ({orders.length})</h1>
          <p style={{ fontSize: 13.5, color: '#6b7280' }}>Process customer orders and update live tracking statuses</p>
        </div>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            className="field-input"
            style={{ maxWidth: 300, minHeight: 40 }}
            placeholder="Search Order ID, name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
          />
          <select
            className="field-select"
            style={{ width: 'auto', minHeight: 40 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="button" className="admin-btn" onClick={load}>Filter</button>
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <strong>{o.order_code}</strong>
                    <div style={{ fontSize: 11.5, color: '#6b7280' }}>
                      {new Date(o.created_at + 'Z').toLocaleDateString()}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{o.phone} • {o.address?.city}</div>
                  </td>
                  <td>{o.items.length} item(s)</td>
                  <td><strong>₹{Number(o.total).toFixed(2)}</strong></td>
                  <td>
                    <strong>{o.payment_method.toUpperCase()}</strong>
                    <div style={{ fontSize: 11.5, color: '#6b7280' }}>{o.payment_status}</div>
                    {o.utr_number && (
                      <div style={{ fontSize: 11, color: '#038d63', fontWeight: 700 }}>UTR: {o.utr_number}</div>
                    )}
                  </td>
                  <td>
                    <select
                      className="field-select"
                      style={{ minHeight: 34, padding: '4px 8px', fontSize: 12.5, width: 'auto' }}
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, { status: e.target.value })}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="admin-btn" onClick={() => setSelected(o)}>
                        <Eye size={14} /> View
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger" onClick={() => deleteOrder(o)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 28, color: '#6b7280' }}>No orders found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div className="admin-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 19, fontWeight: 800 }}>Order {selected.order_code}</h2>
                <span className={`status-badge status-${selected.status}`}>{selected.status}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelected(null)}><X size={20} /></button>
            </div>

            <div className="page-card" style={{ marginBottom: 12 }}>
              <strong>Shipping Address</strong>
              <div style={{ fontSize: 14, marginTop: 4 }}>{selected.address.fullName} ({selected.phone})</div>
              <div style={{ fontSize: 13.5, color: '#535766' }}>
                {selected.address.house}, {selected.address.area}, {selected.address.city}, {selected.address.state} — {selected.address.pincode}
              </div>
            </div>

            <div className="page-card" style={{ marginBottom: 12 }}>
              <strong>Ordered Items</strong>
              {selected.items.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid #f0f0f5' }}>
                  <img src={item.image} alt="" style={{ width: 48, height: 48, objectFit: 'contain', borderRadius: 6, border: '1px solid #ececf2' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      Qty: {item.qty} • Size: {item.size || 'Std'} {item.color ? `• ${item.color}` : ''}
                    </div>
                  </div>
                  <strong>₹{(item.price * item.qty).toFixed(2)}</strong>
                </div>
              ))}
              <div className="summary-row" style={{ marginTop: 10 }}><span>Subtotal:</span><span>₹{Number(selected.subtotal).toFixed(2)}</span></div>
              {selected.combo_discount > 0 && <div className="summary-row"><span>Combo Discount:</span><span>− ₹{Number(selected.combo_discount).toFixed(2)}</span></div>}
              {selected.coupon_discount > 0 && <div className="summary-row"><span>Coupon ({selected.coupon_code}):</span><span>− ₹{Number(selected.coupon_discount).toFixed(2)}</span></div>}
              <div className="summary-row"><span>Shipping ({selected.delivery_option}):</span><span>₹{Number(selected.shipping_fee).toFixed(2)}</span></div>
              <div className="summary-row total"><span>Total:</span><span>₹{Number(selected.total).toFixed(2)}</span></div>
            </div>

            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Order Status</label>
                <select
                  className="field-select"
                  value={selected.status}
                  onChange={(e) => updateOrderStatus(selected.id, { status: e.target.value })}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label">Payment Status</label>
                <select
                  className="field-select"
                  value={selected.payment_status}
                  onChange={(e) => updateOrderStatus(selected.id, { payment_status: e.target.value })}
                >
                  <option value="COD Pending">COD Pending</option>
                  <option value="Awaiting UPI Payment">Awaiting UPI Payment</option>
                  <option value="UPI Paid (Verify UTR)">UPI Paid (Verify UTR)</option>
                  <option value="UPI Submitted">UPI Submitted</option>
                  <option value="Paid">Paid</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
