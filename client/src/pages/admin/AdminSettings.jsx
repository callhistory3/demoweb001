import React, { useEffect, useState } from 'react';
import { Save, KeyRound, Smartphone } from 'lucide-react';
import { adminFetch } from './adminApi';
import { useStore } from '../../context/StoreContext';

export default function AdminSettings() {
  const { showToast, refreshBootstrap } = useStore();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    adminFetch('/api/admin/settings').then((r) => setForm(r.settings || {}));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(form) });
      await refreshBootstrap();
      showToast('Store & UPI payment settings saved live!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/change-password', { method: 'POST', body: JSON.stringify(pwForm) });
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Admin password updated!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleFlag = (key) => {
    setForm((prev) => ({ ...prev, [key]: String(prev[key] ?? '1') === '1' ? '0' : '1' }));
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Store &amp; UPI Payment Settings</h1>
      <p style={{ fontSize: 13.5, color: '#6b7280', marginBottom: 18 }}>
        Set your Merchant UPI ID, control which UPI apps are shown to shoppers, and decide which app opens on PayNow.
      </p>

      <form onSubmit={handleSave}>
        {/* Dedicated UPI Payment & App Controls Card */}
        <div className="admin-card" style={{ borderColor: '#ecc6e8', background: '#fffcff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Smartphone size={19} color="#9f2089" />
            <h2 style={{ fontSize: 17, fontWeight: 800, color: '#570d48' }}>UPI Payment &amp; App Controls</h2>
          </div>
          <p style={{ fontSize: 12.5, color: '#6b7280', marginBottom: 16 }}>
            Configure your Merchant UPI ID, toggle visible UPI apps on <code>/payment</code>, and set which app opens when a customer clicks <strong>PayNow</strong>.
          </p>

          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Merchant UPI ID (VPA)</label>
              <input
                className="field-input"
                placeholder="yourbusiness@okaxis or 9876543210@ybl"
                value={form.upi_id || ''}
                onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Merchant Payee Name</label>
              <input
                className="field-input"
                placeholder="ShopBazaar"
                value={form.upi_payee_name || ''}
                onChange={(e) => setForm({ ...form, upi_payee_name: e.target.value })}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Which UPI Apps Are Displayed on Checkout</label>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 14,
                padding: '12px 14px',
                borderRadius: 10,
                background: '#ffffff',
                border: '1px solid #e5e7eb',
              }}
            >
              {[
                { key: 'upi_show_gpay', label: 'G Pay (Google Pay)' },
                { key: 'upi_show_phonepe', label: 'PhonePe' },
                { key: 'upi_show_paytm', label: 'Paytm' },
                { key: 'upi_show_other', label: 'Other UPI Apps' },
              ].map((item) => (
                <label
                  key={item.key}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={String(form[item.key] ?? '1') === '1'}
                    onChange={() => toggleFlag(item.key)}
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Default Pre-Selected App on /payment</label>
              <select
                className="field-select"
                value={form.upi_default_app || 'phonepe'}
                onChange={(e) => setForm({ ...form, upi_default_app: e.target.value })}
              >
                <option value="phonepe">PhonePe</option>
                <option value="gpay">G Pay (Google Pay)</option>
                <option value="paytm">Paytm</option>
                <option value="other">Other UPI Apps</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Admin Redirect Rule (Which App Opens on PayNow)</label>
              <select
                className="field-select"
                value={form.upi_redirect_mode || 'user_choice'}
                onChange={(e) => setForm({ ...form, upi_redirect_mode: e.target.value })}
              >
                <option value="user_choice">Follow User&apos;s Selected App</option>
                <option value="phonepe">Always Open PhonePe (Admin Override)</option>
                <option value="gpay">Always Open Google Pay (Admin Override)</option>
                <option value="paytm">Always Open Paytm (Admin Override)</option>
                <option value="generic">Always Open Generic UPI Chooser (upi://pay)</option>
              </select>
            </div>
          </div>

          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">When User Picks &quot;Other UPI&quot; — Open This App</label>
              <select
                className="field-select"
                value={form.upi_other_target || 'phonepe'}
                onChange={(e) => setForm({ ...form, upi_other_target: e.target.value })}
              >
                <option value="phonepe">PhonePe (phonepe://pay)</option>
                <option value="gpay">Google Pay (tez://upi/pay)</option>
                <option value="paytm">Paytm (paytmmp://pay)</option>
                <option value="generic">System UPI App Chooser (upi://pay)</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Extra Online UPI Discount (₹)</label>
              <input
                type="number"
                min={0}
                className="field-input"
                value={form.upi_online_discount ?? '33'}
                onChange={(e) => setForm({ ...form, upi_online_discount: e.target.value })}
              />
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={String(form.enable_cod || '0') === '1'}
                onChange={() => setForm((prev) => ({ ...prev, enable_cod: String(prev.enable_cod || '0') === '1' ? '0' : '1' }))}
              />
              Also show Cash on Delivery (COD) on Payment page
            </label>
          </div>

          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save UPI & Store Settings'}
          </button>
        </div>

        {/* Store Branding Card */}
        <div className="admin-card">
          <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>Store Branding &amp; General Configuration</h2>

          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Main Website Name (Header, Banner, Footer &amp; Tab Title)</label>
              <input
                className="field-input"
                value={form.store_display_name || form.store_name || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm({ ...form, store_display_name: val, store_name: val.toLowerCase() });
                }}
                placeholder="e.g. ShopBazaar"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Header Logo Wordmark (custom override)</label>
              <input
                className="field-input"
                value={form.store_name || ''}
                onChange={(e) => setForm({ ...form, store_name: e.target.value })}
                placeholder="e.g. shopbazaar"
              />
            </div>
          </div>

          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Primary Tagline</label>
              <input className="field-input" value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Secondary Tagline</label>
              <input className="field-input" value={form.sub_tagline || ''} onChange={(e) => setForm({ ...form, sub_tagline: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div className="field-group">
              <label className="field-label">Primary Brand Color</label>
              <input type="color" className="field-input" style={{ padding: 4 }} value={form.primary_color || '#9F2089'} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Express Shipping Fee (₹)</label>
              <input type="number" className="field-input" value={form.express_shipping_fee || '49'} onChange={(e) => setForm({ ...form, express_shipping_fee: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">2+ Items Combo Discount (%)</label>
              <input type="number" className="field-input" value={form.combo_discount_pct || '10'} onChange={(e) => setForm({ ...form, combo_discount_pct: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Daily Deals Timer (Hours)</label>
              <input type="number" className="field-input" value={form.daily_deals_hours || '10'} onChange={(e) => setForm({ ...form, daily_deals_hours: e.target.value })} />
            </div>
          </div>

          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Default Seller Name</label>
              <input className="field-input" value={form.seller_name || ''} onChange={(e) => setForm({ ...form, seller_name: e.target.value })} />
            </div>
            <div className="field-group">
              <label className="field-label">Support Email</label>
              <input className="field-input" value={form.support_email || ''} onChange={(e) => setForm({ ...form, support_email: e.target.value })} />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Footer Copyright Line</label>
            <input className="field-input" value={form.copyright_text || ''} onChange={(e) => setForm({ ...form, copyright_text: e.target.value })} />
          </div>

          <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save All Settings'}
          </button>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="admin-card" style={{ maxWidth: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <KeyRound size={18} color="#9f2089" />
          <h2 style={{ fontSize: 16, fontWeight: 800 }}>Change Admin Password</h2>
        </div>
        <div className="field-group">
          <label className="field-label">Current Password</label>
          <input type="password" className="field-input" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
        </div>
        <div className="field-group">
          <label className="field-label">New Password (min 6 chars)</label>
          <input type="password" className="field-input" required minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
        </div>
        <button type="submit" className="admin-btn">Update Password</button>
      </form>
    </div>
  );
}
