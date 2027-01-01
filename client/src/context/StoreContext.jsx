import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  cart: 'sb_cart_v1',
  wishlist: 'sb_wishlist_v1',
  address: 'sb_address_v1',
  profile: 'sb_profile_v1',
  prefs: 'sb_prefs_v1',
  recentOrders: 'sb_recent_orders_v1',
  deliveryOption: 'sb_delivery_v1',
  adminToken: 'sb_admin_token_v1',
};

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState({
    store_name: 'shopbazaar',
    store_display_name: 'ShopBazaar',
    tagline: 'Lowest Prices Best Quality Shopping',
    sub_tagline: 'Trusted by Families Across India',
    primary_color: '#9F2089',
    accent_dark: '#570D48',
    seller_name: 'ShopBazaar Official',
    support_email: 'support@shopbazaar.local',
    support_phone: '+91 98765 43210',
    express_shipping_fee: '49',
    combo_discount_pct: '10',
    daily_deals_hours: '10',
    upi_id: 'shopbazaar@upi',
    upi_payee_name: 'ShopBazaar',
    upi_online_discount: '33',
    upi_show_gpay: '1',
    upi_show_phonepe: '1',
    upi_show_paytm: '1',
    upi_show_other: '1',
    upi_default_app: 'phonepe',
    upi_redirect_mode: 'user_choice',
    upi_other_target: 'phonepe',
    enable_cod: '0',
    copyright_text: '© 2026 ShopBazaar Commerce Pvt. Ltd. All rights reserved.',
  });
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [bootstrapped, setBootstrapped] = useState(false);

  const [cart, setCart] = useState(() => readLS(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState(() => readLS(STORAGE_KEYS.wishlist, []));
  const [savedAddress, setSavedAddress] = useState(() =>
    readLS(STORAGE_KEYS.address, {
      fullName: '',
      phone: '',
      pincode: '',
      city: '',
      state: 'Maharashtra',
      house: '',
      area: '',
    })
  );
  const [profile, setProfile] = useState(() =>
    readLS(STORAGE_KEYS.profile, { fullName: '', phone: '', email: '', gender: 'Male' })
  );
  const [prefs, setPrefs] = useState(() =>
    readLS(STORAGE_KEYS.prefs, { whatsappUpdates: true, promoEmails: false })
  );
  const [recentOrderCodes, setRecentOrderCodes] = useState(() =>
    readLS(STORAGE_KEYS.recentOrders, [])
  );
  const [deliveryOption, setDeliveryOption] = useState(() =>
    readLS(STORAGE_KEYS.deliveryOption, 'standard')
  );
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2600 ? null : prev));
    }, 2800);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/store/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) {
        const merged = { ...data.settings };
        if (
          merged.store_display_name &&
          merged.store_display_name.toLowerCase() !== 'shopbazaar' &&
          (!merged.store_name || merged.store_name.toLowerCase() === 'shopbazaar')
        ) {
          merged.store_name = merged.store_display_name.toLowerCase();
        }
        setSettings((prev) => ({ ...prev, ...merged }));
        if (merged.primary_color) {
          document.documentElement.style.setProperty('--brand', merged.primary_color);
        }
        if (merged.accent_dark) {
          document.documentElement.style.setProperty('--brand-dark', merged.accent_dark);
        }
        const siteName = merged.store_display_name || merged.store_name;
        if (siteName) {
          document.title = `Daily Deals & Shopping — ${siteName}`;
        }
      }
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.banners)) setBanners(data.banners);
    } catch (err) {
      console.error('Bootstrap failed:', err);
    } finally {
      setBootstrapped(true);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.address, JSON.stringify(savedAddress));
  }, [savedAddress]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.recentOrders, JSON.stringify(recentOrderCodes));
  }, [recentOrderCodes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.deliveryOption, JSON.stringify(deliveryOption));
  }, [deliveryOption]);

  const addToCart = useCallback(
    (product, options = {}) => {
      const size = options.size || (product.sizes && product.sizes[0]) || 'Standard';
      const color = options.color || (product.colors && product.colors[0]) || 'Default';
      const trouserSize =
        options.trouserSize ||
        (product.trouser_sizes && product.trouser_sizes.length > 0 ? product.trouser_sizes[1] || product.trouser_sizes[0] : '');
      const key = `${product.id}__${size}__${color}__${trouserSize}`;

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], qty: Math.min(20, updated[idx].qty + (options.qty || 1)) };
          return updated;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            title: product.title,
            image: product.image,
            price: Number(product.price),
            mrp: Number(product.mrp),
            size,
            color,
            trouserSize,
            qty: options.qty || 1,
          },
        ];
      });

      if (options.openDrawer !== false) {
        setCartDrawerOpen(true);
      }
      if (!options.silent) {
        showToast('Added to your cart');
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback((key, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const toggleWishlist = useCallback(
    (product) => {
      setWishlist((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        if (exists) {
          showToast('Removed from Wishlist', 'info');
          return prev.filter((p) => p.id !== product.id);
        }
        showToast('Saved to Wishlist');
        return [
          {
            id: product.id,
            slug: product.slug,
            title: product.title,
            image: product.image,
            price: product.price,
            mrp: product.mrp,
            discount_pct: product.discount_pct,
            rating: product.rating,
            review_count: product.review_count,
            special_offer_text: product.special_offer_text,
            urgency_text: product.urgency_text,
            sizes: product.sizes,
            colors: product.colors,
            trouser_sizes: product.trouser_sizes,
          },
          ...prev,
        ];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback((id) => wishlist.some((p) => p.id === id), [wishlist]);

  const recordOrderCode = useCallback((code) => {
    setRecentOrderCodes((prev) => [code, ...prev.filter((c) => c !== code)].slice(0, 15));
  }, []);

  const cartTotals = useMemo(() => {
    const totalItems = cart.reduce((acc, i) => acc + i.qty, 0);
    const subtotal = cart.reduce((acc, i) => acc + i.price * i.qty, 0);
    const totalMrp = cart.reduce((acc, i) => acc + i.mrp * i.qty, 0);
    const comboPct = Number(settings.combo_discount_pct || 10);
    const comboDiscount = totalItems >= 2 ? Math.round(((subtotal * comboPct) / 100) * 100) / 100 : 0;
    const couponDiscount = appliedCoupon ? Number(appliedCoupon.discount || 0) : 0;
    const expressFee = Number(settings.express_shipping_fee || 49);
    const shippingFee = totalItems === 0 ? 0 : deliveryOption === 'express' ? expressFee : 0;
    const orderTotal = Math.max(
      0,
      Math.round((subtotal - comboDiscount - couponDiscount + shippingFee) * 100) / 100
    );
    return {
      totalItems,
      subtotal,
      totalMrp,
      comboPct,
      comboDiscount,
      couponDiscount,
      shippingFee,
      expressFee,
      orderTotal,
    };
  }, [cart, deliveryOption, appliedCoupon, settings.combo_discount_pct, settings.express_shipping_fee]);

  const value = {
    settings,
    categories,
    banners,
    bootstrapped,
    refreshBootstrap,
    cart,
    cartTotals,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartDrawerOpen,
    setCartDrawerOpen,
    wishlist,
    toggleWishlist,
    isWishlisted,
    savedAddress,
    setSavedAddress,
    profile,
    setProfile,
    prefs,
    setPrefs,
    recentOrderCodes,
    recordOrderCode,
    deliveryOption,
    setDeliveryOption,
    appliedCoupon,
    setAppliedCoupon,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
