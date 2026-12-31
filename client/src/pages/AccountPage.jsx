import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, MapPin, Bell, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { INDIAN_STATES } from './AddressPage';
import Header from '../components/Header';
import Footer from '../components/Footer';
import BottomNav from '../components/BottomNav';

export default function AccountPage() {
  const { profile, setProfile, savedAddress, setSavedAddress, prefs, setPrefs, showToast } = useStore();
  const [profForm, setProfForm] = useState(profile);
  const [addrForm, setAddrForm] = useState(savedAddress);
  const [prefForm, setPrefForm] = useState(prefs);

  return (
    <div className="store-shell">
      <Header />
      <main className="container" style={{ flex: 1, maxWidth: 820, padding: '20px 14px 36px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>My Account</h1>
          <Link to="/admin" className="header-admin-pill" style={{ padding: '8px 14px', fontSize: 13 }}>
            <ShieldCheck size={15} /> Open Store Admin Panel
          </Link>
        </div>

        {/* Profile */}
        <form
          className="page-card"
          onSubmit={(e) => {
            e.preventDefault();
            setProfile(profForm);
            showToast('Profile saved');
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <User size={19} color="#9f2089" />
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Profile</h2>
          </div>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Full Name</label>
              <input
                className="field-input"
                value={profForm.fullName}
                onChange={(e) => setProfForm({ ...profForm, fullName: e.target.value })}
                placeholder="Your Name"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Phone</label>
              <input
                className="field-input"
                value={profForm.phone}
                onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })}
                placeholder="10-digit mobile"
              />
            </div>
          </div>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Email (optional)</label>
              <input
                type="email"
                className="field-input"
                value={profForm.email}
                onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Gender</label>
              <select
                className="field-select"
                value={profForm.gender}
                onChange={(e) => setProfForm({ ...profForm, gender: e.target.value })}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn-solid-brand" style={{ padding: '0 22px', height: 42 }}>
            Save Profile
          </button>
        </form>

        {/* Delivery Address */}
        <form
          className="page-card"
          onSubmit={(e) => {
            e.preventDefault();
            setSavedAddress(addrForm);
            showToast('Default delivery address saved');
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <MapPin size={19} color="#3f51d4" />
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Delivery Address</h2>
          </div>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Full Name</label>
              <input
                className="field-input"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Mobile Number</label>
              <input
                className="field-input"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">PIN Code</label>
              <input
                className="field-input"
                value={addrForm.pincode}
                onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">City</label>
              <input
                className="field-input"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Flat / House No., Building</label>
            <input
              className="field-input"
              value={addrForm.house}
              onChange={(e) => setAddrForm({ ...addrForm, house: e.target.value })}
            />
          </div>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Area / Street</label>
              <input
                className="field-input"
                value={addrForm.area}
                onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">State</label>
              <select
                className="field-select"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn-solid-brand" style={{ padding: '0 22px', height: 42 }}>
            Save Address
          </button>
        </form>

        {/* Preferences */}
        <form
          className="page-card"
          onSubmit={(e) => {
            e.preventDefault();
            setPrefs(prefForm);
            showToast('Preferences saved');
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Bell size={19} color="#038d63" />
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Preferences</h2>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, fontSize: 14 }}>
            <input
              type="checkbox"
              checked={prefForm.whatsappUpdates}
              onChange={(e) => setPrefForm({ ...prefForm, whatsappUpdates: e.target.checked })}
            />
            Receive Order &amp; Shipping Updates on WhatsApp
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, fontSize: 14 }}>
            <input
              type="checkbox"
              checked={prefForm.promoEmails}
              onChange={(e) => setPrefForm({ ...prefForm, promoEmails: e.target.checked })}
            />
            Receive Daily Deals &amp; Offer Emails
          </label>
          <button type="submit" className="btn-outline-brand" style={{ padding: '0 20px', height: 40 }}>
            Save Preferences
          </button>
        </form>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
