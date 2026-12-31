import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react';
import { adminFetch, uploadAdminImage } from './adminApi';
import { useStore } from '../../context/StoreContext';

export default function AdminCategories() {
  const { showToast, refreshBootstrap } = useStore();
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', icon: '/images/jacket-biker-black.jpg', banner_subtitle: 'Free Delivery', sort_order: 1, is_active: true });

  const load = () => adminFetch('/api/admin/categories').then((r) => setCategories(r.categories || []));
  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({ name: '', slug: '', icon: '/images/jacket-biker-black.jpg', banner_subtitle: 'Free Delivery', sort_order: categories.length + 1, is_active: true });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({ name: c.name, slug: c.slug, icon: c.icon, banner_subtitle: c.banner_subtitle || '', sort_order: c.sort_order, is_active: Boolean(c.is_active) });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminFetch(`/api/admin/categories/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        showToast('Category updated');
      } else {
        await adminFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(form) });
        showToast('Category created');
      }
      setModalOpen(false);
      load();
      refreshBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    await adminFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
    showToast('Category removed');
    load();
    refreshBootstrap();
  };

  return (
    <div>
      <div className="admin-card-head">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Categories ({categories.length})</h1>
          <p style={{ fontSize: 13.5, color: '#6b7280' }}>Manage the circular category strip and promo banners</p>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={openNew}>
          <Plus size={16} /> Add Category
        </button>
      </div>

      <div className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Category</th>
                <th>Slug</th>
                <th>Products</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td>{c.sort_order}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={c.icon} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '1px solid #ecc6e8' }} />
                      <div>
                        <strong>{c.name}</strong>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{c.banner_subtitle}</div>
                      </div>
                    </div>
                  </td>
                  <td><code>{c.slug}</code></td>
                  <td>{c.product_count}</td>
                  <td>
                    <span className={`status-badge ${c.is_active ? 'status-Delivered' : 'status-Cancelled'}`}>
                      {c.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="admin-btn" onClick={() => openEdit(c)}><Pencil size={14} /> Edit</button>
                      <button type="button" className="admin-btn admin-btn-danger" onClick={() => handleDelete(c)}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="admin-modal" style={{ maxWidth: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>{editingId ? 'Edit Category' : 'Add Category'}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X size={19} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="field-group">
                <label className="field-label">Category Name</label>
                <input className="field-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              {!editingId && (
                <div className="field-group">
                  <label className="field-label">Slug (auto-generated if blank)</label>
                  <input className="field-input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                </div>
              )}
              <div className="field-group">
                <label className="field-label">Banner Subtitle</label>
                <input className="field-input" value={form.banner_subtitle} onChange={(e) => setForm({ ...form, banner_subtitle: e.target.value })} />
              </div>
              <div className="field-group">
                <label className="field-label">Icon Image URL or Upload</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="field-input" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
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
                        setForm((prev) => ({ ...prev, icon: url }));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="field-row-2">
                <div className="field-group">
                  <label className="field-label">Sort Order</label>
                  <input type="number" className="field-input" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
                </div>
                <div className="field-group" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 10 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="admin-btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-btn admin-btn-primary">Save Category</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
