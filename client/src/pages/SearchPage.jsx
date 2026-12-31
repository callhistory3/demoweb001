import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import Header from '../components/Header';
import ProductCard from '../components/ProductCard';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

export default function SearchPage() {
  const { categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const activeCategory = searchParams.get('category') || 'all';
  const [sort, setSort] = useState('default');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (activeCategory && activeCategory !== 'all') params.set('category', activeCategory);
    if (sort !== 'default') params.set('sort', sort);

    fetch(`/api/store/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) setProducts(data.products || []);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, activeCategory, sort]);

  const selectCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="store-shell">
      <Header initialQuery={q} />

      <main className="container" style={{ flex: 1, paddingBottom: 28 }}>
        <div className="filter-chips">
          <button
            type="button"
            className={`filter-chip ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => selectCategory('all')}
          >
            All Products
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              className={`filter-chip ${activeCategory === cat.slug ? 'active' : ''}`}
              onClick={() => selectCategory(cat.slug)}
            >
              {cat.name} ({cat.product_count})
            </button>
          ))}
        </div>

        <div className="section-header">
          <div>
            <h1 className="section-title">
              {q ? `Results for "${q}"` : activeCategory === 'all' ? 'All Products' : activeCategory.replace(/-/g, ' ')}
            </h1>
            <p className="section-subtitle">{products.length} products found</p>
          </div>
          <select
            className="field-select"
            style={{ width: 'auto', minHeight: 38, padding: '6px 12px', fontSize: 13 }}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="default">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#7e808c' }}>Searching catalog...</div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No matching products found</div>
            <p style={{ fontSize: 13.5, color: '#7e808c', marginBottom: 14 }}>
              Try searching for Jackets, Combos, Dry Fruits, Smartwatch, or Cookware.
            </p>
            <button
              type="button"
              className="btn-solid-brand"
              style={{ padding: '0 22px' }}
              onClick={() => setSearchParams({})}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
