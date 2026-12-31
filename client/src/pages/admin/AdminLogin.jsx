import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { setAdminToken } from './adminApi';

export default function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('admin@shopbazaar.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
      } else {
        setAdminToken(data.token);
        if (onLogin) onLogin(data.admin);
        navigate('/admin');
      }
    } catch {
      setError('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-wrap">
      <div className="admin-login-card">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: '#fcf0fa',
              color: '#9f2089',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <ShieldCheck size={28} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#111827' }}>Store Admin Panel</h1>
          <p style={{ fontSize: 13.5, color: '#6b7280', marginTop: 4 }}>
            Sign in to manage products, orders, banners &amp; settings
          </p>
        </div>

        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: 13,
              marginBottom: 14,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label">Admin Email</label>
            <input
              type="email"
              className="field-input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Password</label>
            <input
              type="password"
              className="field-input"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="btn-solid-brand"
            style={{ width: '100%', marginTop: 6 }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: 16,
            padding: '10px 12px',
            borderRadius: 10,
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            fontSize: 12.5,
            color: '#475569',
          }}
        >
          <strong>Default Credentials:</strong>
          <div>Email: <code>admin@shopbazaar.com</code></div>
          <div>Password: <code>admin123</code></div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Link to="/home" style={{ fontSize: 13, fontWeight: 700, color: '#9f2089', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft size={14} /> Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
