import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Package, Headphones, User } from 'lucide-react';

export default function BottomNav() {
  const { pathname } = useLocation();
  const isHome = pathname === '/' || pathname === '/home';

  const items = [
    { to: '/home', label: 'Home', icon: Home, active: isHome },
    { to: '/category', label: 'Categories', icon: LayoutGrid, active: pathname.startsWith('/category') },
    { to: '/order', label: 'My Orders', icon: Package, active: pathname.startsWith('/order') },
    { to: '/help', label: 'Help', icon: Headphones, active: pathname.startsWith('/help') },
    { to: '/account', label: 'Account', icon: User, active: pathname.startsWith('/account') },
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Bottom navigation">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link key={item.to} to={item.to} className={`bottom-nav-item ${item.active ? 'active' : ''}`}>
            <Icon size={20} strokeWidth={item.active ? 2.4 : 1.9} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
