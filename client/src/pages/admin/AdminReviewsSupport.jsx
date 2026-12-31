import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, CheckCircle2, Upload, X, Star } from 'lucide-react';
import { adminFetch, uploadAdminImage } from './adminApi';
import { useStore } from '../../context/StoreContext';

const EMPTY_REVIEW = {
  product_id: '',
  author_name: '',
  rating: 5,
  title: '',
  body: '',
  helpful_yes: 0,
  photos: [],
  is_approved: true,
};

export default function AdminReviewsSupport() {
  const { showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'reviews' ? 'reviews' : 'reviews';
  const initialProduct = searchParams.get('product') || 'all';

  const [tab, setTab] = useState(searchParams.get('tab') || initialTab);
  const [productFilter, setProductFilter] = useState(initialProduct);
  const [tickets, setTickets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_REVIEW);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async (prodId = productFilter) => {
    const [tRes, rRes, pRes] = await Promise.all([
      adminFetch('/api/admin/tickets'),
      adminFetch(`/api/admin/reviews?product_id=${encodeURIComponent(prodId)}`),
      adminFetch('/api/admin/products'),
    ]);
    setTickets(tRes.tickets || []);
    setReviews(rRes.reviews || []);
    setProducts(pRes.products || []);
  };

  useEffect(() => {
    load(productFilter);
  }, [productFilter]);

  const openCreateReview = () => {
    setEditingId(null);
    const defaultProdId =
      productFilter !== 'all' ? Number(productFilter) : products[0]?.id || '';
    setForm({ ...EMPTY_REVIEW, product_id: defaultProdId });
    setPhotoUrlInput('');
    setModalOpen(true);
  };

  const openEditReview = (r) => {
    setEditingId(r.id);
    setForm({
      product_id: r.product_id,
      author_name: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      helpful_yes: r.helpful_yes || 0,
      photos: Array.isArray(r.photos) ? r.photos : [],
      is_approved: Boolean(r.is_approved),
    });
    setPhotoUrlInput('');
    setModalOpen(true);
  };

  const handleUploadPhoto = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const f of files) {
        const url = await uploadAdminImage(f);
        uploaded.push(url);
      }
      setForm((prev) => ({ ...prev, photos: [...prev.photos, ...uploaded] }));
      showToast(`${uploaded.length} review photo(s) uploaded`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addPhotoUrl = () => {
    const clean = photoUrlInput.trim();
    if (!clean) return;
    setForm((prev) => ({ ...prev, photos: [...prev.photos, clean] }));
    setPhotoUrlInput('');
  };

  const removePhoto = (idx) => {
    setForm((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== idx) }));
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        product_id: Number(form.product_id),
        rating: Number(form.rating),
        helpful_yes: Number(form.helpful_yes || 0),
      };
      if (editingId) {
        await adminFetch(`/api/admin/reviews/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Review updated');
      } else {
        await adminFetch('/api/admin/reviews', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Manual review added to product!');
      }
      setModalOpen(false);
      load(productFilter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const resolveTicket = async (t) => {
    const reply = window.prompt('Optional reply note for this ticket:', t.admin_reply || 'Resolved by support team.');
    if (reply === null) return;
    await adminFetch(`/api/admin/tickets/${t.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Resolved', admin_reply: reply }),
    });
    showToast('Ticket marked Resolved');
    load();
  };

  const deleteReview = async (r) => {
    if (!window.confirm('Delete this review?')) return;
    await adminFetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
    showToast('Review deleted');
    load(productFilter);
  };

  return (
    <div>
      <div className="admin-card-head">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Product Reviews &amp; Support Inbox</h1>
          <p style={{ fontSize: 13.5, color: '#6b7280' }}>
            Add manual reviews with photos for any product, edit existing reviews, or resolve customer tickets
          </p>
        </div>
        {tab === 'reviews' && (
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreateReview}>
            <Plus size={16} /> Add Review for Product
          </button>
        )}
      </div>

      <div className="filter-chips" style={{ marginTop: 0 }}>
        <button
          type="button"
          className={`filter-chip ${tab === 'reviews' ? 'active' : ''}`}
          onClick={() => {
            setTab('reviews');
            setSearchParams({ tab: 'reviews', ...(productFilter !== 'all' ? { product: productFilter } : {}) });
          }}
        >
          Product Reviews ({reviews.length})
        </button>
        <button
          type="button"
          className={`filter-chip ${tab === 'tickets' ? 'active' : ''}`}
          onClick={() => {
            setTab('tickets');
            setSearchParams({ tab: 'tickets' });
          }}
        >
          Support Tickets ({tickets.length})
        </button>
      </div>

      {tab === 'tickets' ? (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Topic / Order</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.name}</strong>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{t.contact}</div>
                    </td>
                    <td>
                      <div>{t.category}</div>
                      {t.order_code && <code style={{ fontSize: 11.5 }}>{t.order_code}</code>}
                    </td>
                    <td style={{ maxWidth: 340 }}>
                      <div>{t.message}</div>
                      {t.admin_reply && (
                        <div style={{ fontSize: 12, color: '#038d63', marginTop: 4 }}>Reply: {t.admin_reply}</div>
                      )}
                    </td>
                    <td><span className={`status-badge status-${t.status}`}>{t.status}</span></td>
                    <td>
                      {t.status !== 'Resolved' && (
                        <button type="button" className="admin-btn admin-btn-primary" onClick={() => resolveTicket(t)}>
                          <CheckCircle2 size={14} /> Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {tickets.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24, color: '#6b7280' }}>No support tickets yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="admin-card">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: '#4b5563' }}>Filter by Product:</label>
            <select
              className="field-select"
              style={{ maxWidth: 380, minHeight: 40 }}
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
            >
              <option value="all">All Products ({products.length})</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} — {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reviewer</th>
                  <th>Product</th>
                  <th>Rating</th>
                  <th>Review &amp; Photos</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.author_name}</strong>
                      <div style={{ fontSize: 11.5, color: '#6b7280' }}>Helpful: {r.helpful_yes}</div>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {r.product_image && (
                          <img
                            src={r.product_image}
                            alt=""
                            style={{ width: 34, height: 34, objectFit: 'contain', borderRadius: 6, border: '1px solid #ececf2' }}
                          />
                        )}
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{r.product_title}</span>
                      </div>
                    </td>
                    <td>
                      <span className="rating-pill">
                        {r.rating} <Star size={11} fill="#fff" />
                      </span>
                    </td>
                    <td style={{ maxWidth: 360 }}>
                      <div style={{ fontWeight: 700 }}>{r.title}</div>
                      <div style={{ fontSize: 12.5, color: '#535766' }}>{r.body}</div>
                      {Array.isArray(r.photos) && r.photos.length > 0 && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          {r.photos.map((ph, idx) => (
                            <img
                              key={idx}
                              src={ph}
                              alt=""
                              style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover', border: '1px solid #e5e7eb' }}
                            />
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="admin-btn" onClick={() => openEditReview(r)}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button type="button" className="admin-btn admin-btn-danger" onClick={() => deleteReview(r)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {reviews.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: '#6b7280' }}>
                      No reviews for this selection yet. Click <strong>Add Review for Product</strong> to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Manual Review Modal */}
      {modalOpen && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="admin-modal" style={{ maxWidth: 620 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>
                {editingId ? 'Edit Product Review' : 'Add Manual Product Review'}
              </h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveReview}>
              <div className="field-group">
                <label className="field-label">Select Product</label>
                <select
                  className="field-select"
                  required
                  value={form.product_id}
                  onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} — {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-row-2">
                <div className="field-group">
                  <label className="field-label">Reviewer Name</label>
                  <input
                    className="field-input"
                    required
                    placeholder="e.g. Pooja Sharma"
                    value={form.author_name}
                    onChange={(e) => setForm({ ...form, author_name: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Star Rating</label>
                  <select
                    className="field-select"
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                  >
                    <option value={5}>5 ★ — Excellent</option>
                    <option value={4}>4 ★ — Very Good</option>
                    <option value={3}>3 ★ — Good</option>
                    <option value={2}>2 ★ — Average</option>
                    <option value={1}>1 ★ — Poor</option>
                  </select>
                </div>
              </div>

              <div className="field-row-2">
                <div className="field-group">
                  <label className="field-label">Review Headline</label>
                  <input
                    className="field-input"
                    required
                    placeholder="e.g. Superb Quality & Fitting"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Helpful &quot;Yes&quot; Count</label>
                  <input
                    type="number"
                    min={0}
                    className="field-input"
                    value={form.helpful_yes}
                    onChange={(e) => setForm({ ...form, helpful_yes: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">Review Text</label>
                <textarea
                  className="field-textarea"
                  rows={3}
                  required
                  placeholder="Really impressed with the fabric quality, stitching, and fast delivery..."
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Review Product Photos (optional — upload or paste image URL)</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                  <input
                    className="field-input"
                    placeholder="/images/jacket-biker-black.jpg or https://..."
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                  />
                  <button type="button" className="admin-btn" style={{ height: 46, whiteSpace: 'nowrap' }} onClick={addPhotoUrl}>
                    Add URL
                  </button>
                  <label className="admin-btn" style={{ height: 46, whiteSpace: 'nowrap' }}>
                    <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload'}
                    <input type="file" accept="image/*" multiple hidden onChange={handleUploadPhoto} />
                  </label>
                </div>

                {form.photos.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {form.photos.map((url, idx) => (
                      <div key={idx} style={{ position: 'relative' }}>
                        <img
                          src={url}
                          alt=""
                          style={{ width: 58, height: 58, borderRadius: 8, objectFit: 'cover', border: '1px solid #e5e7eb' }}
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          style={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            border: 'none',
                            background: '#ef4444',
                            color: '#ffffff',
                            fontSize: 12,
                            cursor: 'pointer',
                          }}
                          aria-label="Remove photo"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                <button type="button" className="admin-btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Review' : 'Add Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
