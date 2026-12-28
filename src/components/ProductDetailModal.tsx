import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, ArrowRight, MessageCircle, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PRODUCTS, PRICING_TIERS } from '../data/storeData';
import { ProductArt } from './ProductArt';

export const ProductDetailModal: React.FC = () => {
  const {
    activeProductId,
    setActiveProductId,
    formatMoney,
    getUnitPrice,
    getUnitsInCartForProduct,
    getTierForUnits,
    addToCart,
    setIsCheckoutOpen,
    showToast,
  } = useStore();

  const product = PRODUCTS.find((p) => p.id === activeProductId);

  const [flavorQuantities, setFlavorQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    if (product) {
      const initial: Record<string, number> = {};
      product.flavors.forEach((f) => {
        initial[f] = 0;
      });
      setFlavorQuantities(initial);
    }
  }, [product?.id]);

  if (!product) return null;

  const existingInCart = getUnitsInCartForProduct(product.id);
  const newlySelectedUnits = Object.values(flavorQuantities).reduce((acc, q) => acc + q, 0);
  const combinedTotalUnits = existingInCart + newlySelectedUnits;

  const activeTier = getTierForUnits(Math.max(combinedTotalUnits, 1));
  const activeUnitPrice = getUnitPrice(product, Math.max(combinedTotalUnits, 1));
  const selectionSubtotal = Number((activeUnitPrice * newlySelectedUnits).toFixed(2));

  const nextTier = PRICING_TIERS.find((t) => t.min > combinedTotalUnits);
  const unitsNeededForNextTier = nextTier ? nextTier.min - combinedTotalUnits : 0;

  const handleQtyChange = (flavor: string, delta: number) => {
    setFlavorQuantities((prev) => ({
      ...prev,
      [flavor]: Math.max(0, (prev[flavor] || 0) + delta),
    }));
  };

  const handleDirectInput = (flavor: string, valStr: string) => {
    const raw = parseInt(valStr, 10);
    setFlavorQuantities((prev) => ({
      ...prev,
      [flavor]: isNaN(raw) ? 0 : Math.max(0, raw),
    }));
  };

  const setAllFlavorsQty = (unitsPerFlavor: number) => {
    const updated: Record<string, number> = {};
    product.flavors.forEach((f) => {
      updated[f] = unitsPerFlavor;
    });
    setFlavorQuantities(updated);
  };

  const commitSelection = (goStraightToCheckout: boolean) => {
    let added = newlySelectedUnits;

    if (added === 0) {
      // Effortless fallback: if user hits Buy Now / Add with nothing ticked, add 1 of the first flavor
      if (goStraightToCheckout) {
        const defaultFlavor = product.flavors[0] || 'Standard';
        addToCart(product.id, defaultFlavor, 1, true);
        added = 1;
      } else {
        showToast('Tap any flavor to add it');
        return;
      }
    } else {
      Object.entries(flavorQuantities).forEach(([flavor, qty]) => {
        if (qty > 0) {
          addToCart(product.id, flavor, qty, true);
        }
      });
    }

    setActiveProductId(null);

    if (goStraightToCheckout) {
      setIsCheckoutOpen(true);
    } else {
      showToast(`Added ${added}× ${product.name} to bag`);
    }
  };

  const isOptionCat = product.cat === 'devices' || product.cat === 'accessories';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto bg-[#07090C]/85 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveProductId(null);
      }}
    >
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#EAE6DF] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#EAE6DF] bg-[#FAF8F5]">
          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-stone-600 min-w-0 truncate">
            <span className="uppercase tracking-wider text-[#80602D] shrink-0">{product.brand}</span>
            <span aria-hidden="true" className="text-stone-300">·</span>
            <span className="truncate text-[#0C0E13] font-bold">{product.name}</span>
          </div>
          <button
            onClick={() => setActiveProductId(null)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-[#0C0E13] hover:bg-[#EBE7DF] transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Compact Visual & Key Specs */}
            <div className="md:col-span-4 flex flex-row md:flex-col gap-3.5 items-center md:items-stretch">
              <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-full md:h-auto md:aspect-square rounded-xl overflow-hidden border border-[#EAE6DF] bg-[#F8F6F2] p-2 flex items-center justify-center shrink-0">
                <ProductArt product={product} size="lg" />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5 text-xs">
                <h2 className="text-base sm:text-lg font-extrabold text-[#0C0E13] tracking-tight leading-snug">
                  {product.name}
                </h2>
                <p className="text-[11px] sm:text-xs text-stone-500 line-clamp-2 leading-relaxed">
                  {product.desc}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-stone-600">
                  {product.nic !== '—' && <span>Nic: <strong className="text-[#0C0E13]">{product.nic}</strong></span>}
                  <span>Box: <strong className="text-[#0C0E13]">{product.pack}</strong></span>
                  <span className={product.stock > 0 ? 'text-emerald-800 font-semibold' : 'text-red-600 font-semibold'}>
                    {product.stock > 0 ? `${product.stock} in stock` : 'Sold out'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Compact Bulk Discounts + Immediate Flavor Picker */}
            <div className="md:col-span-8 flex flex-col min-w-0">
              {/* Compact Volume Discount Strip */}
              <div className="mb-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#80602D] mb-1.5">
                  Automatic Bulk Pricing
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {PRICING_TIERS.map((tier) => {
                    const tierUnitPrice = Number((product.price * (1 - tier.off)).toFixed(2));
                    const isCurrentActive = activeTier.min === tier.min;
                    return (
                      <div
                        key={tier.min}
                        className={`px-2.5 py-1.5 rounded-lg border text-center transition-colors ${
                          isCurrentActive
                            ? 'bg-[#F5EFE6] border-[#B89360] text-[#0C0E13]'
                            : 'bg-[#FAF8F5] border-[#EAE6DF] text-stone-600'
                        }`}
                      >
                        <div className="text-[10px] font-semibold truncate">{tier.min}+ units</div>
                        <div className="font-mono text-xs font-bold tabular-nums">
                          {formatMoney(tierUnitPrice)}
                          {tier.off > 0 && (
                            <span className="text-[9px] text-[#124E33] ml-1">-{Math.round(tier.off * 100)}%</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Flavor Header & Quick Presets */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-[#0C0E13]">
                    Tap to pick {isOptionCat ? 'options' : 'flavors'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Tap any row for +1, or adjust quantities below
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllFlavorsQty(1)}
                    className="px-2 py-1 rounded-md bg-[#F5F2EC] hover:bg-[#EBE7DF] font-semibold text-stone-700 transition-colors cursor-pointer text-[11px]"
                  >
                    1 each
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllFlavorsQty(5)}
                    className="px-2 py-1 rounded-md bg-[#F5F2EC] hover:bg-[#EBE7DF] font-semibold text-stone-700 transition-colors cursor-pointer text-[11px]"
                  >
                    5 each
                  </button>
                  {newlySelectedUnits > 0 && (
                    <button
                      type="button"
                      onClick={() => setAllFlavorsQty(0)}
                      className="px-2 py-1 rounded-md bg-white border border-[#EAE6DF] hover:bg-stone-50 font-medium text-stone-500 transition-colors cursor-pointer text-[11px]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Flavor Picker Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.flavors.map((flavor) => {
                  const qty = flavorQuantities[flavor] || 0;
                  return (
                    <div
                      key={flavor}
                      onClick={() => handleQtyChange(flavor, 1)}
                      className={`p-2.5 sm:p-3 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer select-none ${
                        qty > 0
                          ? 'border-[#B89360] bg-[#FAF6F0] shadow-2xs'
                          : 'border-[#EAE6DF] bg-white hover:border-[#C5A880]/70 hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-[#0C0E13] truncate">
                          {flavor}
                        </span>
                        <span className="text-[11px] text-stone-500 font-mono">
                          {qty > 0 ? (
                            <span className="text-[#80602D] font-semibold">
                              {formatMoney(qty * activeUnitPrice)}
                            </span>
                          ) : (
                            formatMoney(activeUnitPrice)
                          )}
                        </span>
                      </div>

                      {/* Stepper stops row click */}
                      <div
                        className="inline-flex items-center rounded-lg bg-white border border-[#EAE6DF] p-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleQtyChange(flavor, -1)}
                          disabled={qty <= 0}
                          className="w-7 h-7 rounded flex items-center justify-center text-stone-700 hover:bg-[#F5F2EC] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          aria-label={`Decrease ${flavor} quantity`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        <input
                          type="text"
                          inputMode="numeric"
                          value={qty}
                          onChange={(e) => handleDirectInput(flavor, e.target.value)}
                          className="w-9 text-center text-xs font-bold font-mono bg-transparent focus:outline-none tabular-nums text-[#0C0E13]"
                          aria-label={`${flavor} quantity`}
                        />

                        <button
                          type="button"
                          onClick={() => handleQtyChange(flavor, 1)}
                          className="w-7 h-7 rounded flex items-center justify-center text-stone-700 hover:bg-[#F5F2EC] transition-colors cursor-pointer"
                          aria-label={`Increase ${flavor} quantity`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Action & Summary Footer */}
        <div className="p-3.5 sm:p-4 bg-[#FAF8F5] border-t border-[#EAE6DF] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-sm sm:text-base font-extrabold text-[#0C0E13] font-mono tabular-nums">
                {newlySelectedUnits > 0 ? `${newlySelectedUnits} selected` : formatMoney(product.price)}
              </span>
              {newlySelectedUnits > 0 && (
                <span className="text-xs font-bold text-[#80602D] font-mono">
                  {formatMoney(selectionSubtotal)}
                </span>
              )}
              {nextTier && newlySelectedUnits > 0 && (
                <span className="text-[11px] text-[#124E33] font-medium">
                  +{unitsNeededForNextTier} more for {Math.round(nextTier.off * 100)}% off
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => commitSelection(false)}
              disabled={newlySelectedUnits === 0 || product.stock === 0}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0C0E13] hover:bg-[#1A1E28] text-white text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#D4B68D]" />
              <span>Add to Bag{newlySelectedUnits > 0 ? ` (${newlySelectedUnits})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => commitSelection(true)}
              disabled={product.stock === 0}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#124E33] hover:bg-[#0E3F29] text-white text-xs font-semibold shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Buy Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
