import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { adminFetch, uploadAdminImage } from './adminApi';
import { useStore } from '../../context/StoreContext';

export default function AdminBanners() {
  const { showToast, refreshBootstrap } = useStore();
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState({
    title: '',
    subtitle: 'UP TO 70% OFF',
    cta_text: 'SHOP NOW',
    target_url: '#jackets',
    image: '/images/hero-jacket-sale.jpg',
    sort_order: 1,
    is_active: true,
  });

  const load = () => adminFetch('/api/admin/banners').then((r) => setBanners(r.banners || []));
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/banners', { method: 'POST', body: JSON.stringify(form) });
      showToast('Hero banner added!');
      setForm({ title: '', subtitle: '', cta_text: 'SHOP NOW', target_url: '#jackets', image: '/images/hero-jacket-sale.jpg', sort_order: banners.length + 1, is_active: true });
      load();
      refreshBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleActive = async (b) => {
    await adminFetch(`/api/admin/banners/${b.id}`, { method: 'PUT', body: JSON.stringify({ is_active: !b.is_active }) });
    load();
    refreshBootstrap();
  };

  const remove = async (b) => {
    if (!window.confirm('Delete this banner?')) return;
    await adminFetch(`/api/admin/banners/${b.id}`, { method: 'DELETE' });
    showToast('Banner deleted');
    load();
    refreshBootstrap();
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Homepage Hero Banners</h1>
      <p style={{ fontSize: 13.5, color: '#6b7280', marginBottom: 18 }}>Control the promotional carousel at the top of the storefront</p>

      <div className="admin-card">
        <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Add New Banner Slide</h2>
        <form onSubmit={handleAdd}>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Banner Title</label>
              <input className="field-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. WINTER MEGA SALE" />
            </div>
            <div className="field-group">
              <label className="field-label">CTA Button Label</label>
              <input className="field-input" value={form.cta_text} onChange={(e) => setForm({ ...form, cta_text: e.target.value })} />
            </div>
          </div>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Target Link / Anchor</label>
              <input className="field-input" value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} placeholder="#jackets or /category/combo-pairs" />
            </div>
            <div className="field-group">
              <label className="field-label">Banner Image URL or Upload</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="field-input" required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
                <label className="admin-btn" style={{ height: 46 }}>
                  <Upload size={14} /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadAdminImage(f);
                      setForm((prev) => ({ ...prev, image: url }));
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
          <button type="submit" className="admin-btn admin-btn-primary">
            <Plus size={15} /> Add Banner
          </button>
        </form>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        {banners.map((b) => (
          <div key={b.id} className="admin-card" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 0 }}>
            <img src={b.image} alt={b.title} style={{ width: 200, height: 90, objectFit: 'cover', borderRadius: 10, border: '1px solid #ececf2' }} />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{b.title}</div>
              <div style={{ fontSize: 13, color: '#6b7280' }}>CTA: {b.cta_text} → <code>{b.target_url}</code></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="admin-btn" onClick={() => toggleActive(b)}>
                {b.is_active ? 'Disable' : 'Enable'}
              </button>
              <button type="button" className="admin-btn admin-btn-danger" onClick={() => remove(b)}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
