import React from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Truck, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductArt } from './ProductArt';
import { STORE_CONFIG } from '../data/storeData';
import { trackWhatsAppClick } from '../utils/analytics';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setIsCartOpen,
    cartLineItems,
    cartCount,
    cartSubtotal,
    cartSavings,
    freeShippingThreshold,
    updateCartQty,
    removeFromCart,
    formatMoney,
    setIsCheckoutOpen,
    getQuickWhatsAppUrl,
  } = useStore();

  if (!isCartOpen) return null;

  const isFreeDelivery = cartSubtotal >= freeShippingThreshold;
  const deliveryShortfall = Math.max(0, freeShippingThreshold - cartSubtotal);
  const deliveryProgressPercent = Math.min(100, Math.round((cartSubtotal / freeShippingThreshold) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#07090C]/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsCartOpen(false);
      }}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 border-l border-[#EAE6DF]"
        role="dialog"
        aria-modal="true"
        aria-label="Your Bag"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE6DF] bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#B58742]" />
            <h2 className="text-sm font-bold text-[#0C0E13]">
              Your Bag ({cartCount} {cartCount === 1 ? 'item' : 'items'})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-500 hover:text-[#0C0E13] hover:bg-[#EBE7DF] transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        <div className="px-5 py-3 bg-[#FAF8F5] border-b border-[#EAE6DF]">
          <div className="flex items-center justify-between text-xs font-medium text-stone-600 mb-1.5">
            <span className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#B58742]" />
              {isFreeDelivery ? (
                <span className="text-emerald-800 font-semibold">Free AU delivery unlocked</span>
              ) : (
                <span>
                  <strong className="text-[#0C0E13] font-mono">{formatMoney(deliveryShortfall)}</strong> away from free delivery
                </span>
              )}
            </span>
            <span className="tabular-nums font-mono font-bold text-stone-800 text-[11px]">
              {deliveryProgressPercent}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#B58742] to-[#D4B68D] rounded-full transition-all duration-300"
              style={{ width: `${deliveryProgressPercent}%` }}
            />
          </div>
        </div>

        {/* Line Items Container */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-[#F0ECE4]">
          {cartLineItems.length === 0 ? (
            <div className="py-20 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-3">
                <ShoppingBag className="w-6 h-6 text-[#C5A880]" />
              </div>
              <h3 className="text-sm font-bold text-[#0C0E13]">
                Your bag is empty
              </h3>
              <p className="mt-1 text-xs text-stone-500 max-w-xs leading-relaxed">
                Tap + Add on any product to start your order.
              </p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#0C0E13] text-[#D4B68D] text-xs font-semibold hover:bg-[#1A1E28] transition-colors cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : (
            cartLineItems.map((item) => (
              <div key={item.key} className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3.5">
                <div className="w-13 h-13 rounded-lg overflow-hidden shrink-0 border border-[#EAE6DF] bg-[#F8F6F2] flex items-center justify-center p-1">
                  <ProductArt product={item.product} size="sm" />
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-xs text-[#0C0E13] truncate">
                    {item.product.name}
                  </h4>
                  <div className="text-xs text-stone-500 flex items-center gap-1.5 mt-0.5 truncate">
                    <span className="font-medium text-stone-700 truncate">{item.flavor}</span>
                    <span aria-hidden="true" className="text-stone-300">·</span>
                    <span className="tabular-nums font-mono shrink-0">{formatMoney(item.unitPrice)}</span>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center rounded-lg bg-white border border-[#EAE6DF] p-0.5">
                      <button
                        onClick={() => updateCartQty(item.key, -1)}
                        className="w-6 h-6 rounded flex items-center justify-center text-stone-700 hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold tabular-nums text-[#0C0E13]">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQty(item.key, 1)}
                        className="w-6 h-6 rounded flex items-center justify-center text-stone-700 hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#0C0E13] tabular-nums">
                        {formatMoney(item.subtotal)}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.key)}
                        className="text-stone-400 hover:text-red-600 transition-colors cursor-pointer p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        {cartLineItems.length > 0 && (
          <div className="p-5 bg-[#FAF8F5] border-t border-[#EAE6DF] space-y-3">
            <div className="space-y-1 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-[#0C0E13] tabular-nums">{formatMoney(cartSubtotal)}</span>
              </div>

              {cartSavings > 0 && (
                <div className="flex justify-between text-[#124E33] font-medium">
                  <span>Bulk discount</span>
                  <span className="font-mono tabular-nums">-{formatMoney(cartSavings)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-semibold text-stone-700">
                  {isFreeDelivery ? 'Free' : formatMoney(STORE_CONFIG.deliveryFee)}
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#EAE6DF] flex justify-between items-baseline">
              <span className="text-xs font-semibold text-stone-600">Total</span>
              <span className="font-mono text-xl font-extrabold text-[#0C0E13] tabular-nums">
                {formatMoney(cartSubtotal + (isFreeDelivery ? 0 : STORE_CONFIG.deliveryFee))}
              </span>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  setIsCheckoutOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#124E33] hover:bg-[#0E3D28] text-white font-semibold text-xs shadow-sm transition-all cursor-pointer"
              >
                <span>Quick Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={getQuickWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('cart_skip_form')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-white hover:bg-[#F3EFE8] text-[#124E33] font-semibold text-xs border border-[#D8D1C5] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Skip form · Send on WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
