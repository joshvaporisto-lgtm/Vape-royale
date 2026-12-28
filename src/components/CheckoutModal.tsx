import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  MessageCircle,
  AlertCircle,
  Copy,
  ChevronDown,
  ChevronUp,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG } from '../data/storeData';
import { trackWhatsAppClick } from '../utils/analytics';

const PROFILE_STORAGE_KEY = 'sh_checkout_profile';

interface SavedProfile {
  contact?: string;
  phone?: string;
  address?: string;
  business?: string;
  shipMethod?: 'standard' | 'express' | 'pickup';
  payMethod?: 'cod' | 'payid' | 'bank';
}

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutOpen,
    setIsCheckoutOpen,
    cartLineItems,
    cartSubtotal,
    freeShippingThreshold,
    formatMoney,
    submitWhatsAppOrder,
    getQuickWhatsAppUrl,
    setIsOrdersOpen,
    showToast,
  } = useStore();

  const [contact, setContact] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [business, setBusiness] = useState('');
  const [notes, setNotes] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [shipMethod, setShipMethod] = useState<'standard' | 'express' | 'pickup'>('standard');
  const [payMethod, setPayMethod] = useState<'cod' | 'payid' | 'bank'>('payid');
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<{
    id: string;
    url: string;
    message: string;
  } | null>(null);

  // Load saved details for effortless repeat ordering
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const saved: SavedProfile = JSON.parse(raw);
        if (saved.contact) setContact(saved.contact);
        if (saved.phone) setPhone(saved.phone);
        if (saved.address) setAddress(saved.address);
        if (saved.business) setBusiness(saved.business);
        if (saved.shipMethod) setShipMethod(saved.shipMethod);
        if (saved.payMethod) setPayMethod(saved.payMethod);
      }
    } catch {
      // storage unavailable
    }
  }, []);

  if (!isCheckoutOpen) return null;

  const isFreeStandard = cartSubtotal >= freeShippingThreshold;
  let deliveryFee = 0;
  if (shipMethod === 'express') {
    deliveryFee = STORE_CONFIG.expressFee;
  } else if (shipMethod === 'standard') {
    deliveryFee = isFreeStandard ? 0 : STORE_CONFIG.deliveryFee;
  }

  const grandTotal = cartSubtotal + deliveryFee;

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setLastPlacedOrder(null);
    setFormError(null);
    setCopied(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!contact.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!phone.trim()) {
      setFormError('Please enter your phone / WhatsApp number.');
      return;
    }
    if (shipMethod !== 'pickup' && !address.trim()) {
      setFormError('Please enter your delivery address.');
      return;
    }

    // Remember details for next order
    try {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({
          contact: contact.trim(),
          phone: phone.trim(),
          address: address.trim(),
          business: business.trim(),
          shipMethod,
          payMethod,
        })
      );
    } catch {
      // storage unavailable
    }

    const result = submitWhatsAppOrder({
      contact: contact.trim(),
      phone: phone.trim(),
      business: business.trim() || undefined,
      address: address.trim(),
      shipMethod,
      payMethod,
      notes: notes.trim() || undefined,
    });

    setLastPlacedOrder({
      id: result.orderId,
      url: result.url,
      message: result.message,
    });

    // Open WhatsApp via anchor click (reliable across mobile browsers and avoids window.open)
    try {
      const link = document.createElement('a');
      link.href = result.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Fallback: user can tap the Open in WhatsApp button on the confirmation screen
    }
  };

  const handleCopy = async () => {
    if (!lastPlacedOrder) return;
    try {
      await navigator.clipboard.writeText(lastPlacedOrder.message);
      setCopied(true);
      showToast('Order message copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-[#07090C]/85 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#EAE6DF] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE6DF] bg-[#FAF8F5]">
          <div>
            <h2 className="text-sm sm:text-base font-serif font-bold text-[#0C0E13]">
              {lastPlacedOrder ? 'Order Ready' : 'Quick Checkout'}
            </h2>
            <p className="text-[11px] text-[#6F6B64] mt-0.5">
              {lastPlacedOrder
                ? 'Tap below to send your order on WhatsApp'
                : '30 seconds · confirm & pay via WhatsApp'}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#6F6B64] hover:text-[#0C0E13] hover:bg-[#EAE6DF] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success confirmation view */}
        {lastPlacedOrder ? (
          <div className="p-6 sm:p-8 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#EBF4EE] text-[#124E33] flex items-center justify-center mb-3">
              <Check className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-serif font-bold text-[#0C0E13]">
              Order {lastPlacedOrder.id} Saved
            </h3>

            <p className="mt-1.5 text-xs text-[#6F6B64] leading-relaxed max-w-sm">
              If WhatsApp didn’t open automatically, tap the green button below to send your order straight to our desk.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 w-full">
              <a
                href={lastPlacedOrder.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#124E33] hover:bg-[#0E3F29] text-white font-semibold text-xs transition-all shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open in WhatsApp</span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FAF8F5] hover:bg-[#EAE6DF] text-[#0C0E13] font-semibold text-xs transition-colors cursor-pointer border border-[#EAE6DF]"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#124E33]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Message'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    setIsOrdersOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-lg bg-[#FAF8F5] hover:bg-[#EAE6DF] text-[#0C0E13] font-semibold text-xs transition-colors cursor-pointer border border-[#EAE6DF]"
                >
                  Order History
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Streamlined Checkout Form */
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4">
            {/* In a hurry? Skip the form */}
            {cartLineItems.length > 0 && (
              <a
                href={getQuickWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('checkout_skip_form')}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#EBF4EE] hover:bg-[#DCECE1] border border-[#C7DFCE] text-[#124E33] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>In a hurry? Skip form & chat on WhatsApp</span>
                </span>
                <MessageCircle className="w-4 h-4 shrink-0" />
              </a>
            )}

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* Compact Order Summary Line */}
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE6DF] flex items-center justify-between text-xs">
              <span className="text-stone-600">
                <strong className="text-[#0C0E13]">
                  {cartLineItems.reduce((sum, i) => sum + i.quantity, 0)} items
                </strong>{' '}
                · {cartLineItems.length} {cartLineItems.length === 1 ? 'flavor' : 'flavors'}
              </span>
              <span className="font-mono font-bold text-[#0C0E13] tabular-nums">
                {formatMoney(cartSubtotal)}
              </span>
            </div>

            {/* Delivery Method Toggle */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#80602D] mb-1.5">
                Delivery
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    id: 'standard',
                    label: 'Standard',
                    sub: isFreeStandard ? 'Free' : formatMoney(STORE_CONFIG.deliveryFee),
                  },
                  {
                    id: 'express',
                    label: 'Express',
                    sub: formatMoney(STORE_CONFIG.expressFee),
                  },
                  {
                    id: 'pickup',
                    label: 'Pickup',
                    sub: 'Free',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShipMethod(opt.id as 'standard' | 'express' | 'pickup')}
                    className={`py-2 px-2 rounded-lg border text-center transition-all cursor-pointer ${
                      shipMethod === opt.id
                        ? 'border-[#0C0E13] bg-[#0C0E13] text-white'
                        : 'border-[#EAE6DF] bg-white text-[#0C0E13] hover:border-[#C5A880]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[10px] font-mono mt-0.5 ${
                        shipMethod === opt.id ? 'text-[#D4B68D]' : 'text-[#6F6B64]'
                      }`}
                    >
                      {opt.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Essential Fields Only */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3C3A36] mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  required
                  placeholder="Full name"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs rounded-lg border border-[#EAE6DF] focus:outline-none focus:border-[#B89360] focus:ring-1 focus:ring-[#B89360] bg-[#FAF8F5] text-[#0C0E13]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C3A36] mb-1">
                  Phone / WhatsApp *
                </label>
                <input
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  required
                  placeholder="04XX XXX XXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs rounded-lg border border-[#EAE6DF] focus:outline-none focus:border-[#B89360] focus:ring-1 focus:ring-[#B89360] bg-[#FAF8F5] text-[#0C0E13]"
                />
              </div>

              {shipMethod !== 'pickup' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#3C3A36] mb-1">
                    Delivery Address *
                  </label>
                  <input
                    type="text"
                    name="street-address"
                    autoComplete="street-address"
                    required
                    placeholder="Street, suburb, state & postcode (e.g. 120 George St, Sydney NSW 2000)"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-lg border border-[#EAE6DF] focus:outline-none focus:border-[#B89360] focus:ring-1 focus:ring-[#B89360] bg-[#FAF8F5] text-[#0C0E13]"
                  />
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#80602D] mb-1.5">
                Payment
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'payid', label: 'PayID / Osko' },
                  { id: 'cod', label: 'Cash on Delivery' },
                  { id: 'bank', label: 'Bank / EFT' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPayMethod(item.id as 'cod' | 'payid' | 'bank')}
                    className={`py-2 px-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer truncate ${
                      payMethod === item.id
                        ? 'border-[#0C0E13] bg-[#0C0E13] text-white'
                        : 'border-[#EAE6DF] bg-white text-[#0C0E13] hover:border-[#C5A880]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Optional Fields */}
            <div>
              <button
                type="button"
                onClick={() => setShowExtras((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6F6B64] hover:text-[#0C0E13] cursor-pointer"
              >
                {showExtras ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>Add note or business name (optional)</span>
              </button>

              {showExtras && (
                <div className="mt-2.5 space-y-2.5 animate-in fade-in duration-150">
                  <input
                    type="text"
                    placeholder="Business name (optional)"
                    value={business}
                    onChange={(e) => setBusiness(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EAE6DF] focus:outline-none focus:border-[#B89360] bg-[#FAF8F5] text-[#0C0E13]"
                  />
                  <textarea
                    rows={2}
                    placeholder="Gate code, delivery note, or backup flavor..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-lg border border-[#EAE6DF] focus:outline-none focus:border-[#B89360] bg-[#FAF8F5] text-[#0C0E13]"
                  />
                </div>
              )}
            </div>

            {/* Submit Bar */}
            <div className="pt-3 border-t border-[#EAE6DF] space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#6F6B64] font-medium">Total to confirm</span>
                <span className="font-mono text-xl font-extrabold text-[#0C0E13] tabular-nums">
                  {formatMoney(grandTotal)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-lg bg-[#124E33] hover:bg-[#0E3F29] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Order on WhatsApp</span>
              </button>

              <p className="text-[11px] text-center text-[#6F6B64]">
                No online card required · By ordering, you confirm you are 18+ in Australia.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
