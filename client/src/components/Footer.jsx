import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Truck, Smartphone } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { settings } = useStore();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-brand-center">
          <div className="footer-wordmark">{settings.store_name || 'shopbazaar'}</div>
          <div className="footer-tagline">{settings.tagline || 'Lowest Prices Best Quality Shopping'}</div>
          <div className="footer-sub">{settings.sub_tagline || 'Trusted by Families Across India'}</div>

          <div style={{ marginTop: 14, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#b8a3b3' }}>
            DOWNLOAD THE APP
          </div>
          <div className="app-badges">
            <a href="#top" className="app-badge-btn" onClick={(e) => e.preventDefault()}>
              <Smartphone size={15} /> Google Play
            </a>
            <a href="#top" className="app-badge-btn" onClick={(e) => e.preventDefault()}>
              <Smartphone size={15} /> App Store
            </a>
          </div>
        </div>

        <div className="footer-trust-strip">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Check size={16} color="#22c55e" /> 7 Days Easy Returns
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Truck size={16} color="#22c55e" /> Fast &amp; Free Delivery
          </div>
        </div>

        <div className="footer-links-grid">
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><Link to="/category/jackets">Winter Jackets</Link></li>
              <li><Link to="/category/combo-pairs">Outfit Combos</Link></li>
              <li><Link to="/category/grocery">Dry Fruits &amp; Grocery</Link></li>
              <li><Link to="/category/smart-gadget">Smart Gadgets</Link></li>
              <li><Link to="/search">All Daily Deals</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Customer Care</h4>
            <ul>
              <li><Link to="/order">Track Order</Link></li>
              <li><Link to="/help">Return Policy &amp; FAQs</Link></li>
              <li><Link to="/help#contact">Contact Support</Link></li>
              <li><Link to="/account">My Account</Link></li>
              <li><Link to="/admin">Admin Panel</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div style={{ fontSize: 22, fontWeight: 800, color: '#9f2089', marginBottom: 4 }}>
            {settings.store_name || 'shopbazaar'}
          </div>
          <div>{settings.copyright_text || '© 2026 ShopBazaar Commerce Pvt. Ltd. All rights reserved.'}</div>
        </div>
      </div>
    </footer>
  );
}
