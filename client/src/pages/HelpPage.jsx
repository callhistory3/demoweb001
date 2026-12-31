import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, RotateCcw, CreditCard, Headphones, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

const FAQS = [
  { cat: 'Delivery', q: 'How do I check my order status?', a: 'Visit the My Orders page and enter your Order ID (e.g. ORD-2026-1001) or 10-digit mobile number to view real-time delivery updates.' },
  { cat: 'Delivery', q: 'Is delivery free on all orders?', a: 'Yes! Standard Delivery (4–5 business days) is 100% FREE across India. Next Day Express delivery is optional at a small flat fee.' },
  { cat: 'Returns', q: 'What is the 7-day return & exchange policy?', a: 'You can request an easy return or size exchange within 7 days of delivery as long as the product is unused with original tags.' },
  { cat: 'Returns', q: 'What if I receive a damaged or wrong item?', a: 'Submit a support ticket below with your Order ID and we will prioritize a free replacement or full refund.' },
  { cat: 'Payments', q: 'Which payment methods are supported?', a: 'We support Cash on Delivery (COD) across serviceable pincodes along with instant digital checkout options.' },
  { cat: 'Offers', q: 'How do combo savings & coupon codes work?', a: 'Adding 2 or more items to your cart automatically unlocks our extra 10% Combo Discount! You can also stack valid coupon codes like WELCOME10.' },
  { cat: 'Account', q: 'How do I save my delivery address for faster checkout?', a: 'Go to the Account tab from the bottom navigation bar to save your profile, default address, and notification preferences.' },
];

export default function HelpPage() {
  const { showToast } = useStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [form, setForm] = useState({ name: '', contact: '', order_code: '', category: 'Delivery', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const visibleFaqs = FAQS.filter((f) => {
    const matchesCat = catFilter === 'All' || f.cat === catFilter;
    const matchesQ =
      !search.trim() ||
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQ;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/store/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setSubmitted(true);
        setForm({ name: '', contact: '', order_code: '', category: 'Delivery', message: '' });
        showToast('Support request submitted! Our team will reach out.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="store-shell">
      <Header />
      <main className="container" style={{ flex: 1, maxWidth: 840, padding: '20px 14px 36px' }}>
        <div className="page-card" style={{ background: 'linear-gradient(135deg, #5f1057, #9f2089)', color: '#ffffff' }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>How can we help?</h1>
          <p style={{ fontSize: 13.5, opacity: 0.9, marginBottom: 14 }}>
            Search answers about delivery, 7-day returns, payments, or contact our support desk.
          </p>
          <div style={{ position: 'relative' }}>
            <Search size={17} style={{ position: 'absolute', left: 13, top: 14, color: '#8b8ba3' }} />
            <input
              className="field-input"
              style={{ paddingLeft: 38 }}
              placeholder="Search FAQs (e.g. returns, delivery, coupon)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 18 }}>
          {[
            { label: 'Orders', icon: Package, to: '/order' },
            { label: 'Returns', icon: RotateCcw, cat: 'Returns' },
            { label: 'Payments', icon: CreditCard, cat: 'Payments' },
            { label: 'Contact', icon: Headphones, href: '#contact' },
          ].map((tile) => {
            const Icon = tile.icon;
            if (tile.to) {
              return (
                <Link key={tile.label} to={tile.to} className="page-card" style={{ textAlign: 'center', marginBottom: 0, padding: 14 }}>
                  <Icon size={22} color="#9f2089" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{tile.label}</div>
                </Link>
              );
            }
            if (tile.href) {
              return (
                <a key={tile.label} href={tile.href} className="page-card" style={{ textAlign: 'center', marginBottom: 0, padding: 14 }}>
                  <Icon size={22} color="#9f2089" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{tile.label}</div>
                </a>
              );
            }
            return (
              <button
                key={tile.label}
                type="button"
                className="page-card"
                style={{ textAlign: 'center', marginBottom: 0, padding: 14, cursor: 'pointer' }}
                onClick={() => setCatFilter(tile.cat)}
              >
                <Icon size={22} color="#9f2089" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontSize: 13, fontWeight: 700 }}>{tile.label}</div>
              </button>
            );
          })}
        </div>

        <div className="filter-chips">
          {['All', 'Delivery', 'Returns', 'Payments', 'Offers', 'Account'].map((c) => (
            <button
              key={c}
              type="button"
              className={`filter-chip ${catFilter === c ? 'active' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <section className="page-card">
          <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Popular FAQs</h2>
          {visibleFaqs.map((f, idx) => (
            <details key={idx} className="faq-item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        <section className="page-card" id="contact">
          <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Need more help? Send a message</h2>
          <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 14 }}>
            Your support request goes directly to the Store Admin Panel for quick resolution.
          </p>
          {submitted && (
            <div className="combo-banner" style={{ marginBottom: 14 }}>
              Ticket received! Our support team will respond shortly.
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Your Name</label>
                <input
                  className="field-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Phone or Email</label>
                <input
                  className="field-input"
                  required
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                />
              </div>
            </div>
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Order ID (Optional)</label>
                <input
                  className="field-input"
                  placeholder="e.g. ORD-2026-1001"
                  value={form.order_code}
                  onChange={(e) => setForm({ ...form, order_code: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Topic</label>
                <select
                  className="field-select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="Delivery">Delivery</option>
                  <option value="Returns">Returns &amp; Exchange</option>
                  <option value="Payments">Payments</option>
                  <option value="General">General Question</option>
                </select>
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Message</label>
              <textarea
                className="field-textarea"
                rows={3}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Describe how we can assist you..."
              />
            </div>
            <button type="submit" className="btn-solid-brand" style={{ padding: '0 24px' }} disabled={submitting}>
              {submitting ? 'Sending...' : 'Submit Support Request'}
            </button>
          </form>
        </section>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
