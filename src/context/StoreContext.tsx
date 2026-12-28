import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import {
  CategoryId,
  OrderRecord,
  PricingTier,
  Product,
  WholesaleAccount,
} from '../types';
import {
  CATEGORIES,
  DEMO_WHOLESALE_ACCOUNT,
  PRICING_TIERS,
  PRODUCTS,
  STORE_CONFIG,
} from '../data/storeData';
import {
  trackAddToCart,
  trackBeginCheckout,
  trackCategoryFilter,
  trackPageView,
  trackViewItem,
  trackWhatsAppOrder,
} from '../utils/analytics';

interface CartLineItem {
  key: string;
  product: Product;
  flavor: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

interface CheckoutData {
  contact: string;
  phone: string;
  business?: string;
  address?: string;
  street?: string;
  city?: string;
  landmark?: string;
  shipMethod: 'standard' | 'express' | 'pickup';
  payMethod: 'cod' | 'payid' | 'bank';
  notes?: string;
}

interface StoreContextType {
  // Navigation / Modal States
  activeCategory: CategoryId | 'all';
  setActiveCategory: (cat: CategoryId | 'all') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  stockOnly: boolean;
  setStockOnly: (val: boolean) => void;
  newOnly: boolean;
  setNewOnly: (val: boolean) => void;
  sortBy: 'featured' | 'popular' | 'price-asc' | 'price-desc' | 'name';
  setSortBy: (sort: 'featured' | 'popular' | 'price-asc' | 'price-desc' | 'name') => void;

  // Selected Product PDP Modal
  activeProductId: string | null;
  setActiveProductId: (id: string | null) => void;

  // Drawer / Modal triggers
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  isOrdersOpen: boolean;
  setIsOrdersOpen: (open: boolean) => void;

  // Pricing Mode
  isWholesaleMode: boolean;
  toggleWholesaleMode: () => void;

  // Cart Management
  cart: Record<string, number>;
  cartLineItems: CartLineItem[];
  cartCount: number;
  cartSubtotal: number;
  cartListTotal: number;
  cartSavings: number;
  freeShippingThreshold: number;
  addToCart: (productId: string, flavor: string, quantity: number, silent?: boolean) => void;
  updateCartQty: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;

  // Price calculations
  getRetailPrice: (p: Product) => number;
  getUnitPrice: (p: Product, unitsOfThisProduct: number) => number;
  getUnitsInCartForProduct: (productId: string) => number;
  getTierForUnits: (units: number) => PricingTier;
  formatMoney: (amount: number) => string;

  // Orders
  orders: OrderRecord[];
  submitWhatsAppOrder: (data: CheckoutData) => { url: string; orderId: string; message: string };
  getQuickWhatsAppUrl: () => string;
  reorder: (orderId: string) => void;

  // Age Gate
  ageVerified: boolean;
  verifyAge: (verified: boolean) => void;

  // Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Navigation & filtering states
  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [stockOnly, setStockOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'popular' | 'price-asc' | 'price-desc' | 'name'>('featured');

  // Modals & Sheets
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Persistent user state (optional)
  const [user, setUser] = useState<WholesaleAccount | null>(() => {
    try {
      const stored = localStorage.getItem('sh_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Always enable direct wholesale case-tier volume pricing for all visitors
  const isWholesaleMode = true;
  const toggleWholesaleMode = () => {
    showToast('Automatic bulk discounts are active on all items');
  };

  // Age verification state
  const [ageVerified, setAgeVerified] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sh_age_verified') === 'true';
    } catch {
      return false;
    }
  });

  const verifyAge = (verified: boolean) => {
    setAgeVerified(verified);
    try {
      localStorage.setItem('sh_age_verified', String(verified));
    } catch {
      // storage unavailable
    }
  };

  // SEO & Deep-linking: listen to URL hash to open products or categories automatically
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (!hash) return;

      // Check if hash matches a product
      const matchedProduct = PRODUCTS.find((p) => p.id === hash);
      if (matchedProduct) {
        setActiveProductId(matchedProduct.id);
        return;
      }

      // Check if hash matches a category
      const matchedCat = CATEGORIES.find((c) => c.id === hash);
      if (matchedCat) {
        setActiveCategory(matchedCat.id);
        const el = document.getElementById('catalog-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Synchronize document title and URL hash dynamically when viewing products
  useEffect(() => {
    if (activeProductId) {
      const product = PRODUCTS.find((p) => p.id === activeProductId);
      if (product) {
        const nextTitle = `${product.name} | Vape Royale Wholesale & Retail`;
        document.title = nextTitle;
        window.history.replaceState(null, '', `#${product.id}`);
        trackPageView(`/#${product.id}`, nextTitle);
        trackViewItem(product);
      }
    } else {
      document.title = 'Vape Royale Australia | Wholesale & Retail Disposable Vapes & Pods';
      if (window.location.hash && PRODUCTS.some((p) => `#${p.id}` === window.location.hash)) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, [activeProductId]);

  useEffect(() => {
    if (activeCategory !== 'all') {
      trackCategoryFilter(activeCategory);
    }
  }, [activeCategory]);

  useEffect(() => {
    if (isCheckoutOpen && cartLineItems.length > 0) {
      trackBeginCheckout(cartLineItems, cartSubtotal);
    }
  }, [isCheckoutOpen]);

  // Cart state: Record of "productId|flavor" -> quantity
  const [cart, setCart] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem('sh_cart');
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sh_cart', JSON.stringify(cart));
    } catch {
      // storage unavailable
    }
  }, [cart]);

  // Orders state
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const stored = localStorage.getItem('sh_orders');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sh_orders', JSON.stringify(orders));
    } catch {
      // storage unavailable
    }
  }, [orders]);

  // Pricing calculations
  const formatMoney = (amount: number) => {
    return `${STORE_CONFIG.currency}${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  };

  // Direct catalog unit price
  const getRetailPrice = (p: Product) => {
    return p.price;
  };

  const getTierForUnits = (units: number): PricingTier => {
    return [...PRICING_TIERS].reverse().find((t) => units >= t.min) || PRICING_TIERS[0];
  };

  const getUnitsInCartForProduct = (productId: string): number => {
    return Object.entries(cart)
      .filter(([key]) => key.startsWith(`${productId}|`))
      .reduce((acc, [, qty]) => acc + qty, 0);
  };

  // Automatic volume discount tier applied to everyone
  const getUnitPrice = (p: Product, unitsOfThisProduct: number) => {
    const tier = getTierForUnits(Math.max(unitsOfThisProduct, 1));
    return Number((p.price * (1 - tier.off)).toFixed(2));
  };

  // Cart derived calculations
  const cartLineItems = useMemo(() => {
    return Object.entries(cart)
      .map(([key, quantity]) => {
        const [productId, flavor] = key.split('|');
        const product = PRODUCTS.find((p) => p.id === productId);
        if (!product || quantity <= 0) return null;

        const totalUnitsForProduct = getUnitsInCartForProduct(productId);
        const unitPrice = getUnitPrice(product, totalUnitsForProduct);
        const subtotal = Number((unitPrice * quantity).toFixed(2));

        return {
          key,
          product,
          flavor,
          quantity,
          unitPrice,
          subtotal,
        };
      })
      .filter((item): item is CartLineItem => item !== null);
  }, [cart, isWholesaleMode]);

  const cartCount = useMemo(() => {
    return Object.values(cart).reduce((acc, q) => acc + q, 0);
  }, [cart]);

  const cartSubtotal = useMemo(() => {
    return cartLineItems.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cartLineItems]);

  const cartListTotal = useMemo(() => {
    return cartLineItems.reduce((acc, item) => {
      const basePrice = item.product.price;
      return acc + basePrice * item.quantity;
    }, 0);
  }, [cartLineItems]);

  const cartSavings = useMemo(() => {
    return Math.max(0, Number((cartListTotal - cartSubtotal).toFixed(2)));
  }, [cartListTotal, cartSubtotal]);

  const freeShippingThreshold = STORE_CONFIG.freeShippingThreshold || 100;

  // Cart actions
  const addToCart = (productId: string, flavor: string, quantity: number, silent = false) => {
    if (quantity <= 0) return;
    const key = `${productId}|${flavor}`;
    const product = PRODUCTS.find((p) => p.id === productId);
    if (product) {
      const updatedUnits = getUnitsInCartForProduct(productId) + quantity;
      const unitPrice = getUnitPrice(product, updatedUnits);
      trackAddToCart(product, flavor, quantity, unitPrice);
    }
    setCart((prev) => ({
      ...prev,
      [key]: (prev[key] || 0) + quantity,
    }));
    if (!silent) {
      showToast(`Added ${quantity}× ${flavor} to bag`);
    }
  };

  const updateCartQty = (key: string, delta: number) => {
    const step = 1;

    setCart((prev) => {
      const current = prev[key] || 0;
      const next = current + delta * step;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return {
        ...prev,
        [key]: next,
      };
    });
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    showToast('Removed item from cart');
  };

  const clearCart = () => {
    setCart({});
  };


  // Quick skip-form WhatsApp URL for 1-tap ordering directly from bag or checkout
  const getQuickWhatsAppUrl = () => {
    const isFree = cartSubtotal >= freeShippingThreshold;
    const estDelivery = isFree ? 0 : STORE_CONFIG.deliveryFee;
    const estTotal = cartSubtotal + estDelivery;

    const lines = [
      'Hi Vape Royale, I’d like to order:',
      '',
      ...cartLineItems.map(
        (item) => `• ${item.quantity}× ${item.product.name} (${item.flavor}) — ${formatMoney(item.subtotal)}`
      ),
      '',
      ...(cartSavings > 0 ? [`Bulk savings: -${formatMoney(cartSavings)}`] : []),
      `Subtotal: ${formatMoney(cartSubtotal)}`,
      `Est. delivery: ${estDelivery === 0 ? 'Free' : formatMoney(estDelivery)}`,
      `*Est. total: ${formatMoney(estTotal)}*`,
      '',
      'Please confirm stock & payment details (I will share my delivery address here).',
    ];

    return `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  // Order submission
  const submitWhatsAppOrder = (data: CheckoutData) => {
    const orderId = `VR-${Date.now().toString().slice(-6)}`;
    const free = freeShippingThreshold;
    const isFree = cartSubtotal >= free;

    let deliveryFee = 0;
    let deliveryLabel = 'Standard Delivery (1–3 days)';

    if (data.shipMethod === 'pickup') {
      deliveryFee = 0;
      deliveryLabel = 'Store Pickup (Free)';
    } else if (data.shipMethod === 'express') {
      deliveryFee = STORE_CONFIG.expressFee;
      deliveryLabel = 'Same-Day Express';
    } else {
      deliveryFee = isFree ? 0 : STORE_CONFIG.deliveryFee;
      deliveryLabel = `Standard Delivery (${isFree ? 'Free' : formatMoney(STORE_CONFIG.deliveryFee)})`;
    }

    const grandTotal = cartSubtotal + deliveryFee;
    const fullAddress =
      data.shipMethod === 'pickup'
        ? 'Store Pickup'
        : (data.address?.trim() ||
            [data.street?.trim(), data.city?.trim()].filter(Boolean).join(', ') +
              (data.landmark?.trim() ? ` (${data.landmark.trim()})` : ''));

    const payLabels = {
      cod: 'Cash on Delivery',
      payid: 'PayID / Osko',
      bank: 'Bank Transfer / EFT',
    };

    // Construct formatted WhatsApp message with markdown
    const messageLines = [
      `*New Order ${orderId}*`,
      `${new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      '',
      '*Items:*',
      ...cartLineItems.map(
        (item) =>
          `• ${item.quantity}× ${item.product.name} [${item.flavor}] @ ${formatMoney(item.unitPrice)} = ${formatMoney(item.subtotal)}`
      ),
      '',
      `Subtotal: ${formatMoney(cartSubtotal)}`,
      ...(cartSavings > 0 ? [`Bulk savings: -${formatMoney(cartSavings)}`] : []),
      `${deliveryLabel}: ${deliveryFee === 0 ? 'Free' : formatMoney(deliveryFee)}`,
      `*Total: ${formatMoney(grandTotal)}*`,
      '',
      '*Details:*',
      `Name: ${data.contact}`,
      ...(data.business ? [`Business: ${data.business}`] : []),
      `Phone: ${data.phone}`,
      data.shipMethod === 'pickup' ? 'Fulfillment: Pickup' : `Address: ${fullAddress}`,
      `Payment: ${payLabels[data.payMethod]}`,
      ...(data.notes ? [`Notes: ${data.notes}`] : []),
      '',
      '_Please confirm stock and dispatch time._',
    ];

    const message = messageLines.join('\n');
    const whatsappUrl = `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;

    const newOrder: OrderRecord = {
      id: orderId,
      date: new Date().toISOString(),
      email: user?.email,
      contact: data.contact,
      phone: data.phone,
      business: data.business,
      items: cartLineItems.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        flavor: item.flavor,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
      subtotal: cartSubtotal,
      deliveryFee,
      total: grandTotal,
      deliveryMethod: deliveryLabel,
      paymentMethod: payLabels[data.payMethod],
      address: fullAddress,
      notes: data.notes,
      status: 'Sent on WhatsApp',
      whatsappUrl,
    };

    trackWhatsAppOrder(orderId, cartLineItems, grandTotal, deliveryFee, data.shipMethod);
    setOrders((prev) => [newOrder, ...prev]);
    clearCart();

    return { url: whatsappUrl, orderId, message };
  };

  const reorder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    let addedCount = 0;
    target.items.forEach((item) => {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (product && product.stock > 0) {
        const key = `${item.productId}|${item.flavor}`;
        setCart((prev) => ({
          ...prev,
          [key]: (prev[key] || 0) + item.quantity,
        }));
        addedCount += item.quantity;
      }
    });

    if (addedCount > 0) {
      showToast(`Added ${addedCount} units from order ${target.id} to cart`);
      setIsOrdersOpen(false);
      setIsCartOpen(true);
    } else {
      showToast('Items from that order are currently out of stock');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        activeCategory,
        setActiveCategory,
        searchQuery,
        setSearchQuery,
        selectedBrand,
        setSelectedBrand,
        stockOnly,
        setStockOnly,
        newOnly,
        setNewOnly,
        sortBy,
        setSortBy,

        activeProductId,
        setActiveProductId,

        isCartOpen,
        setIsCartOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        isOrdersOpen,
        setIsOrdersOpen,

        isWholesaleMode,
        toggleWholesaleMode,

        cart,
        cartLineItems,
        cartCount,
        cartSubtotal,
        cartListTotal,
        cartSavings,
        freeShippingThreshold,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,

        getRetailPrice,
        getUnitPrice,
        getUnitsInCartForProduct,
        getTierForUnits,
        formatMoney,

        orders,
        submitWhatsAppOrder,
        getQuickWhatsAppUrl,
        reorder,

        ageVerified,
        verifyAge,

        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
