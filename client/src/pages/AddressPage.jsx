import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import CheckoutStepper from '../components/CheckoutStepper';

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Chandigarh', 'Puducherry', 'Ladakh',
];

export default function AddressPage() {
  const { savedAddress, setSavedAddress, cart, showToast } = useStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: savedAddress.fullName || '',
    phone: savedAddress.phone || '',
    pincode: savedAddress.pincode || '',
    city: savedAddress.city || '',
    state: savedAddress.state || 'Maharashtra',
    house: savedAddress.house || '',
    area: savedAddress.area || '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (form.fullName.trim().length < 3) {
      return setError('Please enter your full name (at least 3 characters).');
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      return setError('Please enter a valid 10-digit Indian mobile number.');
    }
    if (!/^[1-9]\d{5}$/.test(form.pincode.trim())) {
      return setError('Please enter a valid 6-digit pincode.');
    }
    if (!form.city.trim() || !form.house.trim()) {
      return setError('Please enter your city and house/building address.');
    }
    setSavedAddress(form);
    showToast('Delivery address saved');
    navigate('/payment');
  };

  return (
    <div>
      <header className="sub-header">
        <div className="sub-header-inner">
          <div className="sub-header-title">
            <button type="button" className="icon-btn" onClick={() => navigate('/cart')} aria-label="Back">
              <ChevronLeft size={22} />
            </button>
            <span>ADD DELIVERY ADDRESS</span>
          </div>
        </div>
      </header>

      <main className="checkout-shell">
        <CheckoutStepper activeStep={2} />

        {cart.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBottom: 14 }}>Your cart is empty.</p>
            <button type="button" className="btn-solid-brand" style={{ padding: '0 24px' }} onClick={() => navigate('/home')}>
              Continue Shopping
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="page-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <MapPin size={20} color="#3f51d4" />
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Address</h2>
            </div>

            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: 13.5,
                  marginBottom: 14,
                }}
              >
                {error}
              </div>
            )}

            <div className="field-group">
              <label className="field-label">Full Name</label>
              <input
                className="field-input"
                required
                minLength={3}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Enter your full name"
              />
            </div>

            <div className="field-group">
              <label className="field-label">Mobile number</label>
              <input
                className="field-input"
                required
                maxLength={10}
                inputMode="numeric"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="10-digit mobile number"
              />
            </div>

            <div className="field-group">
              <label className="field-label">Pincode</label>
              <input
                className="field-input"
                required
                maxLength={6}
                inputMode="numeric"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                placeholder="6-digit pincode"
              />
            </div>

            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">City</label>
                <input
                  className="field-input"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="City"
                />
              </div>
              <div className="field-group">
                <label className="field-label">State</label>
                <select
                  className="field-select"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">House No., Building Name</label>
              <input
                className="field-input"
                required
                value={form.house}
                onChange={(e) => setForm({ ...form, house: e.target.value })}
                placeholder="Flat / House no., Building"
              />
            </div>

            <div className="field-group">
              <label className="field-label">Road name, Area, Colony</label>
              <input
                className="field-input"
                required
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                placeholder="Street, Area, Landmark"
              />
            </div>

            <div className="checkout-sticky-bar">
              <div className="checkout-sticky-inner">
                <button type="submit" className="btn-solid-brand" style={{ width: '100%' }}>
                  Save Address and Continue
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
