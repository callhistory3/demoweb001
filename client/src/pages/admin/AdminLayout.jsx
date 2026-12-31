import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Image,
  Tag,
  MessageSquare,
  Settings,
  ExternalLink,
  LogOut,
} from 'lucide-react';
import { adminFetch, getAdminToken, setAdminToken } from './adminApi';
import AdminLogin from './AdminLogin';
import { useStore } from '../../context/StoreContext';

export default function AdminLayout() {
  const { settings } = useStore();
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setChecking(false);
      return;
    }
    adminFetch('/api/admin/me')
      .then((res) => setAdmin(res.admin))
      .catch(() => setAdmin(null))
      .finally(() => setChecking(false));
  }, []);

  const handleLogout = () => {
    setAdminToken('');
    setAdmin(null);
    navigate('/admin');
  };

  if (checking) {
    return <div style={{ textAlign: 'center', padding: 60, color: '#6b7280' }}>Checking admin session...</div>;
  }

  if (!admin) {
    return <AdminLogin onLogin={setAdmin} />;
  }

  const navItems = [
    { to: '/admin', end: true, label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
    { to: '/admin/banners', label: 'Banners & Hero', icon: Image },
    { to: '/admin/coupons', label: 'Coupons & Offers', icon: Tag },
    { to: '/admin/support', label: 'Reviews & Tickets', icon: MessageSquare },
    { to: '/admin/settings', label: 'UPI & Store Settings', icon: Settings },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-title">{settings.store_display_name || 'ShopBazaar'}</div>
          <div className="admin-brand-sub">Commerce Admin Console</div>
        </div>

        <nav style={{ display: 'grid', gap: 4 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'grid', gap: 8 }}>
          <Link to="/home" className="admin-nav-link" target="_blank" rel="noreferrer">
            <ExternalLink size={16} />
            <span>View Live Store</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="admin-nav-link"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Admin Workspace</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Signed in as {admin.email}</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/home" className="admin-btn">
              <ExternalLink size={14} /> Storefront
            </Link>
          </div>
        </header>

        <main className="admin-content">
          <Outlet context={{ admin }} />
        </main>
      </div>
    </div>
  );
}
