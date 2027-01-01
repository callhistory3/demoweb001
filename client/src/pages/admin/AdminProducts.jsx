import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Upload, X, Star } from 'lucide-react';
import { adminFetch, uploadAdminImage } from './adminApi';
import { useStore } from '../../context/StoreContext';

const EMPTY_FORM = {
  title: '',
  category_slug: 'jackets',
  home_section: 'jackets',
  price: 599,
  mrp: 1799,
  stock: 50,
  rating: 4.3,
  review_count: 120,
  image: '/images/jacket-biker-black.jpg',
  images: ['/images/jacket-biker-black.jpg'],
  description: '',
  highlightsText: '',
  sizesText: 'S, M, L, XL, 2XL',
  colorsText: 'Black, Navy',
  trouserSizesText: '',
  seller_name: 'ShopBazaar Official',
  is_featured: false,
  is_active: true,
};

const SAMPLE_BULK_TEMPLATE = {
  products: [
    {
      title: 'Classic Fleece-Lined Winter Bomber Jacket',
      slug: 'classic-fleece-lined-winter-bomber-jacket',
      category_slug: 'jackets',
      home_section: 'jackets',
      price: 649,
      mrp: 1999,
      rating: 4.4,
      review_count: 185,
      stock: 45,
      image: '/images/jacket-biker-black.jpg',
      images: ['/images/jacket-biker-black.jpg', '/images/jacket-cord-brown.jpg'],
      description: 'Warm winter bomber jacket with brushed fleece inner lining and ribbed cuffs.',
      highlights: ['Wind-resistant outer fabric', 'Soft inner fleece lining', 'Two zip side pockets'],
      sizes: ['S', 'M', 'L', 'XL', '2XL'],
      colors: ['Black', 'Brown'],
      trouser_sizes: [],
      seller_name: 'ShopBazaar Official',
      is_featured: true,
    },
  ],
};

export default function AdminProducts() {
  const { showToast, refreshBootstrap } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(() => JSON.stringify(SAMPLE_BULK_TEMPLATE, null, 2));
  const [bulkReport, setBulkReport] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        adminFetch(`/api/admin/products?category=${encodeURIComponent(catFilter)}&q=${encodeURIComponent(search)}`),
        adminFetch('/api/admin/categories'),
      ]);
      setProducts(pRes.products || []);
      setCategories(cRes.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [catFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category_slug: categories[0]?.slug || 'jackets', images: [EMPTY_FORM.image] });
    setImageUrlInput('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    const gallery = Array.isArray(p.images) && p.images.length > 0 ? p.images : p.image ? [p.image] : [];
    const normalizedGallery = p.image && !gallery.includes(p.image) ? [p.image, ...gallery] : gallery;
    setForm({
      title: p.title,
      category_slug: p.category_slug,
      home_section: p.home_section || '',
      price: p.price,
      mrp: p.mrp,
      stock: p.stock,
      rating: p.rating,
      review_count: p.review_count,
      image: p.image || normalizedGallery[0] || '',
      images: normalizedGallery,
      description: p.description || '',
      highlightsText: (p.highlights || []).join('\n'),
      sizesText: (p.sizes || []).join(', '),
      colorsText: (p.colors || []).join(', '),
      trouserSizesText: (p.trouser_sizes || []).join(', '),
      seller_name: p.seller_name || 'ShopBazaar Official',
      is_featured: Boolean(p.is_featured),
      is_active: Boolean(p.is_active),
    });
    setImageUrlInput('');
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const url = await uploadAdminImage(file);
        uploadedUrls.push(url);
      }
      setForm((prev) => {
        const nextImages = [...(prev.images || []), ...uploadedUrls];
        return {
          ...prev,
          image: prev.image || uploadedUrls[0],
          images: nextImages,
        };
      });
      showToast(`${uploadedUrls.length} photo${uploadedUrls.length > 1 ? 's' : ''} uploaded!`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setForm((prev) => {
      const existing = prev.images || [];
      const nextImages = existing.includes(clean) ? existing : [...existing, clean];
      return { ...prev, image: prev.image || clean, images: nextImages };
    });
    setImageUrlInput('');
  };

  const handleSetMainImage = (url) => {
    setForm((prev) => {
      const others = (prev.images || []).filter((img) => img !== url);
      return { ...prev, image: url, images: [url, ...others] };
    });
  };

  const handleRemoveImage = (url) => {
    setForm((prev) => {
      const remaining = (prev.images || []).filter((img) => img !== url);
      const nextMain = prev.image === url ? remaining[0] || '' : prev.image;
      return { ...prev, image: nextMain, images: remaining };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const gallery = (form.images || []).filter(Boolean);
    const mainImg = form.image || gallery[0] || '/images/jacket-biker-black.jpg';
    const finalGallery = gallery.includes(mainImg) ? gallery : [mainImg, ...gallery];

    setSaving(true);
    const payload = {
      title: form.title,
      category_slug: form.category_slug,
      home_section: form.home_section,
      price: Number(form.price),
      mrp: Number(form.mrp),
      stock: Number(form.stock),
      rating: Number(form.rating),
      review_count: Number(form.review_count),
      image: mainImg,
      images: finalGallery,
      description: form.description,
      highlights: form.highlightsText.split('\n').map((s) => s.trim()).filter(Boolean),
      sizes: form.sizesText.split(',').map((s) => s.trim()).filter(Boolean),
      colors: form.colorsText.split(',').map((s) => s.trim()).filter(Boolean),
      trouser_sizes: form.trouserSizesText.split(',').map((s) => s.trim()).filter(Boolean),
      seller_name: form.seller_name,
      is_featured: form.is_featured,
      is_active: form.is_active,
    };

    try {
      if (editingId) {
        await adminFetch(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Product updated!');
      } else {
        await adminFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product added!');
      }
      setModalOpen(false);
      loadData();
      refreshBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.title}"?`)) return;
    try {
      await adminFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      showToast('Product deleted');
      loadData();
      refreshBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const runBulkRequest = async (dryRun) => {
    setBulkReport(null);
    let list;
    try {
      const parsed = JSON.parse(bulkText);
      list = Array.isArray(parsed) ? parsed : parsed.products;
      if (!Array.isArray(list) || list.length === 0) {
        return showToast('Provide a JSON array or { "products": [...] } object.', 'error');
      }
    } catch {
      return showToast('Invalid JSON syntax. Please fix formatting first.', 'error');
    }

    setBulkBusy(true);
    try {
      const res = await adminFetch('/api/admin/products/bulk', {
        method: 'POST',
        body: JSON.stringify({ products: list, dry_run: dryRun }),
      });
      setBulkReport(res);
      if (dryRun) {
        showToast(`Checked ${res.total}: ${res.valid_count} ready, ${res.skipped_duplicates} duplicate(s), ${res.invalid_count} invalid`);
      } else {
        showToast(`Imported ${res.created} new product(s) (${res.skipped_duplicates} duplicates skipped)`);
        loadData();
        refreshBootstrap();
      }
    } catch (err) {
      showToast(err.message || 'Bulk request failed', 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBulkText(String(reader.result || ''));
      setBulkReport(null);
      showToast(`Loaded ${file.name} — click Validate & Check Duplicates`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const downloadTemplate = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_BULK_TEMPLATE, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-import-template.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="admin-card-head">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Products ({products.length})</h1>
          <p style={{ fontSize: 13.5, color: '#6b7280' }}>Add, edit, bulk-import, price, and organize your storefront catalog</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="admin-btn" onClick={() => setBulkOpen(true)}>
            <Upload size={15} /> Bulk Import JSON
          </button>
          <button type="button" className="admin-btn admin-btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add New Product
          </button>
        </div>
      </div>

      <div className="admin-card">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            className="field-input"
            style={{ maxWidth: 320, minHeight: 40 }}
            placeholder="Search products by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
          />
          <select
            className="field-select"
            style={{ width: 'auto', minHeight: 40 }}
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <button type="button" className="admin-btn" onClick={loadData}>Search</button>
        </div>

        {loading ? (
          <div style={{ padding: 24, color: '#6b7280' }}>Loading products...</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price / MRP</th>
                  <th>Stock</th>
                  <th>Home Section</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={p.image}
                          alt=""
                          style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8, border: '1px solid #ececf2' }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, maxWidth: 260 }}>{p.title}</div>
                          <div style={{ fontSize: 11.5, color: '#6b7280' }}>★ {p.rating} ({p.review_count})</div>
                        </div>
                      </div>
                    </td>
                    <td>{p.category_slug}</td>
                    <td>
                      <strong>₹{p.price}</strong>{' '}
                      <span className="price-mrp">₹{p.mrp}</span>
                      <div style={{ fontSize: 11.5, color: '#038d63', fontWeight: 700 }}>{p.discount_pct}% off</div>
                    </td>
                    <td>{p.stock}</td>
                    <td>{p.home_section || '—'}</td>
                    <td>
                      <span className={`status-badge ${p.is_active ? 'status-Delivered' : 'status-Cancelled'}`}>
                        {p.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link
                          to={`/admin/support?tab=reviews&product=${p.id}`}
                          className="admin-btn"
                          title="Manage Reviews for this Product"
                        >
                          <Star size={14} color="#038d63" /> Reviews
                        </Link>
                        <button type="button" className="admin-btn" onClick={() => openEdit(p)}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button type="button" className="admin-btn admin-btn-danger" onClick={() => handleDelete(p)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bulk Import Modal with Validation & Duplicate Detection */}
      {bulkOpen && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setBulkOpen(false)}>
          <div className="admin-modal" style={{ maxWidth: 740 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>Bulk Import Products (JSON)</h2>
              <button type="button" className="icon-btn" onClick={() => setBulkOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 10 }}>
              Validates every row and automatically skips duplicates without overwriting or deleting existing products.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <label className="admin-btn">
                <Upload size={14} /> Load .json File
                <input type="file" accept=".json,application/json" hidden onChange={handleBulkFileUpload} />
              </label>
              <button type="button" className="admin-btn" onClick={downloadTemplate}>
                Download JSON Template
              </button>
            </div>

            <textarea
              className="field-textarea"
              rows={11}
              style={{ fontFamily: 'monospace', fontSize: 12.5 }}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setBulkReport(null);
              }}
            />

            {bulkReport && (
              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 10,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: 13,
                }}
              >
                <div style={{ fontWeight: 800, marginBottom: 6 }}>
                  {bulkReport.dry_run ? 'Validation Preview (No Changes Saved Yet)' : 'Import Completed'}
                </div>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span>Total: <strong>{bulkReport.total}</strong></span>
                  <span style={{ color: '#038d63' }}>
                    {bulkReport.dry_run ? 'Ready to Import' : 'Created'}:{' '}
                    <strong>{bulkReport.dry_run ? bulkReport.valid_count : bulkReport.created}</strong>
                  </span>
                  <span style={{ color: '#b45309' }}>Duplicates Skipped: <strong>{bulkReport.skipped_duplicates}</strong></span>
                  <span style={{ color: '#b91c1c' }}>Invalid Rows: <strong>{bulkReport.invalid_count}</strong></span>
                </div>

                {bulkReport.duplicates?.length > 0 && (
                  <div style={{ marginTop: 6, color: '#92400e', fontSize: 12 }}>
                    <strong>Duplicates skipped:</strong>
                    <ul style={{ paddingLeft: 18, marginTop: 3 }}>
                      {bulkReport.duplicates.slice(0, 6).map((d) => (
                        <li key={`${d.index}-${d.title}`}>Row #{d.index} &quot;{d.title}&quot; — {d.reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {bulkReport.invalid?.length > 0 && (
                  <div style={{ marginTop: 6, color: '#b91c1c', fontSize: 12 }}>
                    <strong>Validation errors:</strong>
                    <ul style={{ paddingLeft: 18, marginTop: 3 }}>
                      {bulkReport.invalid.slice(0, 6).map((inv) => (
                        <li key={`${inv.index}-${inv.title}`}>Row #{inv.index} &quot;{inv.title}&quot; — {inv.errors.join(' ')}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" className="admin-btn" onClick={() => setBulkOpen(false)}>Close</button>
              <button type="button" className="admin-btn" disabled={bulkBusy} onClick={() => runBulkRequest(true)}>
                {bulkBusy ? 'Checking...' : 'Validate & Check Duplicates'}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                disabled={bulkBusy}
                onClick={() => runBulkRequest(false)}
              >
                {bulkBusy ? 'Importing...' : 'Import Valid Products'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="admin-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="admin-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 19, fontWeight: 800 }}>{editingId ? 'Edit Product' : 'Add New Product'}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="field-group">
                <label className="field-label">Product Title</label>
                <input
                  className="field-input"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>

              <div className="field-row-2">
                <div className="field-group">
                  <label className="field-label">Category</label>
                  <select
                    className="field-select"
                    value={form.category_slug}
                    onChange={(e) => setForm({ ...form, category_slug: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Homepage Section Placement</label>
                  <select
                    className="field-select"
                    value={form.home_section}
                    onChange={(e) => setForm({ ...form, home_section: e.target.value })}
                  >
                    <option value="">Trending / Category Only</option>
                    <option value="jackets">Top Grid (Jackets / Deals)</option>
                    <option value="combo-pairs">Combo Pairs</option>
                    <option value="dry-fruits">Dry Fruits &amp; Grocery</option>
                    <option value="home-kitchen">Home &amp; Kitchen</option>
                    <option value="smart-gadgets">Smart Gadgets</option>
                    <option value="women-fashion">Women Fashion</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="field-group">
                  <label className="field-label">Selling Price (₹)</label>
                  <input
                    type="number"
                    className="field-input"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">MRP (₹)</label>
                  <input
                    type="number"
                    className="field-input"
                    required
                    min={1}
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Stock Qty</label>
                  <input
                    type="number"
                    className="field-input"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">
                  Product Photos ({(form.images || []).length} uploaded — select multiple files at once)
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    className="field-input"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="Paste image URL & click Add URL, or click Upload Photos..."
                  />
                  <button
                    type="button"
                    className="admin-btn"
                    style={{ whiteSpace: 'nowrap', height: 46 }}
                    onClick={handleAddImageUrl}
                  >
                    Add URL
                  </button>
                  <label className="admin-btn admin-btn-primary" style={{ whiteSpace: 'nowrap', height: 46 }}>
                    <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload Photos'}
                    <input type="file" accept="image/*" multiple hidden onChange={handleUpload} />
                  </label>
                </div>

                {(form.images || []).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                    {(form.images || []).map((imgUrl, idx) => {
                      const isMain = imgUrl === form.image;
                      return (
                        <div
                          key={`${imgUrl}-${idx}`}
                          style={{
                            position: 'relative',
                            width: 82,
                            borderRadius: 10,
                            border: isMain ? '2px solid #9f2089' : '1px solid #e2e4ec',
                            background: '#ffffff',
                            padding: 4,
                            textAlign: 'center',
                          }}
                        >
                          <img
                            src={imgUrl}
                            alt={`Product ${idx + 1}`}
                            style={{ width: '100%', height: 64, objectFit: 'contain', borderRadius: 6 }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(imgUrl)}
                            aria-label="Remove photo"
                            style={{
                              position: 'absolute',
                              top: -7,
                              right: -7,
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              border: 'none',
                              background: '#ef4444',
                              color: '#ffffff',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                              lineHeight: '20px',
                            }}
                          >
                            ×
                          </button>
                          {isMain ? (
                            <div
                              style={{
                                marginTop: 4,
                                fontSize: 10,
                                fontWeight: 800,
                                color: '#ffffff',
                                background: '#9f2089',
                                borderRadius: 4,
                                padding: '2px 4px',
                              }}
                            >
                              MAIN
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetMainImage(imgUrl)}
                              style={{
                                marginTop: 4,
                                width: '100%',
                                border: '1px solid #e5e7eb',
                                background: '#f9fafb',
                                color: '#374151',
                                fontSize: 10,
                                fontWeight: 700,
                                borderRadius: 4,
                                padding: '2px 4px',
                                cursor: 'pointer',
                              }}
                            >
                              Set Main
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="field-row-2">
                <div className="field-group">
                  <label className="field-label">Sizes (comma separated)</label>
                  <input
                    className="field-input"
                    value={form.sizesText}
                    onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                    placeholder="S, M, L, XL, 2XL"
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Colors (comma separated)</label>
                  <input
                    className="field-input"
                    value={form.colorsText}
                    onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                    placeholder="Black, Brown"
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">Trouser Sizes (optional, for combos)</label>
                <input
                  className="field-input"
                  value={form.trouserSizesText}
                  onChange={(e) => setForm({ ...form, trouserSizesText: e.target.value })}
                  placeholder="28, 30, 32, 34, 36"
                />
              </div>

              <div className="field-group">
                <label className="field-label">Description</label>
                <textarea
                  className="field-textarea"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Highlights (one bullet per line)</label>
                <textarea
                  className="field-textarea"
                  rows={3}
                  value={form.highlightsText}
                  onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 20, marginBottom: 18 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  Active on Storefront
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  />
                  Featured Deal
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="admin-btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
