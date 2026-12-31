import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminFetch } from './adminApi';
import { useStore } from '../../context/StoreContext';

export default function AdminCoupons() {
  const { showToast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: '', type: 'percent', value: 10, min_order: 499, max_discount: 300 });

  const load = () => adminFetch('/api/admin/coupons').then((r) => setCoupons(r.coupons || []));
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/coupons', { method: 'POST', body: JSON.stringify(form) });
      showToast('Coupon created');
      setForm({ code: '', type: 'percent', value: 10, min_order: 499, max_discount: 300 });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggle = async (c) => {
    await adminFetch(`/api/admin/coupons/${c.id}`, { method: 'PUT', body: JSON.stringify({ is_active: !c.is_active }) });
    load();
  };

  const remove = async (c) => {
    await adminFetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
    showToast('Coupon removed');
    load();
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Coupons &amp; Promo Codes</h1>
      <p style={{ fontSize: 13.5, color: '#6b7280', marginBottom: 18 }}>Create percentage or flat discount codes usable at checkout</p>

      <div className="admin-card">
        <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, alignItems: 'end' }}>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Coupon Code</label>
            <input className="field-input" required placeholder="FESTIVE20" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Discount Type</label>
            <select className="field-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat Amount (₹)</option>
            </select>
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Value</label>
            <input type="number" className="field-input" required min={1} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Min Order (₹)</label>
            <input type="number" className="field-input" min={0} value={form.min_order} onChange={(e) => setForm({ ...form, min_order: Number(e.target.value) })} />
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Max Cap (₹)</label>
            <input type="number" className="field-input" min={0} value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: Number(e.target.value) })} />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary" style={{ height: 46, justifyContent: 'center' }}>
            <Plus size={15} /> Create
          </button>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Min Order</th>
                <th>Max Cap</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td><strong><code>{c.code}</code></strong></td>
                  <td>{c.type === 'percent' ? `${c.value}% OFF` : `₹${c.value} FLAT`}</td>
                  <td>₹{c.min_order}</td>
                  <td>{c.max_discount > 0 ? `₹${c.max_discount}` : 'No cap'}</td>
                  <td>
                    <span className={`status-badge ${c.is_active ? 'status-Delivered' : 'status-Cancelled'}`}>
                      {c.is_active ? 'Active' : 'Paused'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="admin-btn" onClick={() => toggle(c)}>
                        {c.is_active ? 'Pause' : 'Activate'}
                      </button>
                      <button type="button" className="admin-btn admin-btn-danger" onClick={() => remove(c)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
