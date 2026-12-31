import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Heart, ShoppingCart, Search, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Header({ initialQuery = '' }) {
  const { settings, cartTotals, wishlist, setCartDrawerOpen } = useStore();
  const [query, setQuery] = useState(initialQuery);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-top">
          <div className="header-left">
            <button
              type="button"
              className="icon-btn"
              aria-label="Categories Menu"
              onClick={() => navigate('/category')}
            >
              <Menu size={22} />
            </button>
            <Link to="/home" className="brand-wordmark">
              {settings.store_name || 'shopbazaar'}
            </Link>
          </div>

          <div className="header-actions">
            <Link to="/admin" className="header-admin-pill" title="Open Admin Panel">
              <ShieldCheck size={14} />
              <span>Admin</span>
            </Link>
            <Link to="/wishlist" className="icon-btn" aria-label="Wishlist">
              <Heart size={22} color="#ED3843" fill={wishlist.length > 0 ? '#ED3843' : 'none'} />
              {wishlist.length > 0 && <span className="cart-badge wishlist-badge">{wishlist.length}</span>}
            </Link>
            <button
              type="button"
              className="icon-btn"
              aria-label="Open Cart"
              onClick={() => setCartDrawerOpen(true)}
            >
              <ShoppingCart size={22} color="#570D48" />
              <span className="cart-badge">{cartTotals.totalItems}</span>
            </button>
          </div>
        </div>

        <form className="header-search-form" onSubmit={handleSearch}>
          <Search size={17} className="header-search-icon" />
          <input
            type="text"
            className="header-search-input"
            placeholder="Search for Jackets, Combos, Dry Fruits, Gadgets, etc."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>
      </div>
    </header>
  );
}
