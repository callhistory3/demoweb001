import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import Header from '../components/Header';
import ProductCard from '../components/ProductCard';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

export default function WishlistPage() {
  const { wishlist } = useStore();

  return (
    <div className="store-shell">
      <Header />
      <main className="container" style={{ flex: 1, padding: '20px 14px 32px' }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.1em', color: '#eb345c' }}>
          YOUR FAVOURITES
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
          <Heart size={22} color="#eb345c" fill="#eb345c" /> My Wishlist ({wishlist.length})
        </h1>

        {wishlist.length === 0 ? (
          <div className="empty-state">
            <Heart size={42} color="#eb345c" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>No saved products yet</div>
            <p style={{ fontSize: 13.5, color: '#7e808c', marginBottom: 16 }}>
              Tap the heart icon on any product to save it here for quick checkout later.
            </p>
            <Link to="/home" className="btn-solid-brand" style={{ padding: '0 24px' }}>
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {wishlist.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
