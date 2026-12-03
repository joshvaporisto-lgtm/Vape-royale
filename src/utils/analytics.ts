import { Product } from '../types';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_MEASUREMENT_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();

let isInitialized = false;

const hasEnvMeasurementId = (): boolean => {
  return Boolean(GA_MEASUREMENT_ID && /^(G|GT|GTM)-[A-Z0-9]+$/i.test(GA_MEASUREMENT_ID));
};

export const isAnalyticsEnabled = (): boolean => {
  return hasEnvMeasurementId() || typeof window.gtag === 'function' || Array.isArray(window.dataLayer);
};

export const initAnalytics = (): void => {
  if (isInitialized || !hasEnvMeasurementId() || !GA_MEASUREMENT_ID) return;

  isInitialized = true;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer.push(args);
    };
    window.gtag('js', new Date());
  }

  window.gtag('config', GA_MEASUREMENT_ID, {
    send_page_view: true,
    anonymize_ip: true,
  });

  // Inject gtag.js script asynchronously if not already loaded
  const existingScript = document.querySelector(
    `script[src*="id=${GA_MEASUREMENT_ID}"]`
  );
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
  }
};

const sendEvent = (eventName: string, params?: Record<string, unknown>): void => {
  if (!isAnalyticsEnabled()) return;
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  } else if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: eventName, ...params });
  }
};

export const trackPageView = (path: string, title?: string): void => {
  if (!isAnalyticsEnabled()) return;
  if (hasEnvMeasurementId() && GA_MEASUREMENT_ID && typeof window.gtag === 'function') {
    window.gtag('config', GA_MEASUREMENT_ID, {
      page_path: path,
      page_title: title || document.title,
    });
  } else {
    sendEvent('page_view', {
      page_path: path,
      page_title: title || document.title,
    });
  }
};

export const trackViewItem = (product: Product): void => {
  sendEvent('view_item', {
    currency: 'USD',
    value: product.price,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        item_brand: product.brand,
        item_category: product.cat,
        price: product.price,
      },
    ],
  });
};

export const trackAddToCart = (
  product: Product,
  flavor: string,
  quantity: number,
  unitPrice: number
): void => {
  sendEvent('add_to_cart', {
    currency: 'USD',
    value: Number((unitPrice * quantity).toFixed(2)),
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        item_brand: product.brand,
        item_category: product.cat,
        item_variant: flavor,
        price: unitPrice,
        quantity,
      },
    ],
  });
};

export const trackBeginCheckout = (
  items: Array<{
    product: Product;
    flavor: string;
    quantity: number;
    unitPrice: number;
  }>,
  totalValue: number
): void => {
  sendEvent('begin_checkout', {
    currency: 'USD',
    value: Number(totalValue.toFixed(2)),
    items: items.map((item) => ({
      item_id: item.product.id,
      item_name: item.product.name,
      item_brand: item.product.brand,
      item_category: item.product.cat,
      item_variant: item.flavor,
      price: item.unitPrice,
      quantity: item.quantity,
    })),
  });
};

export const trackWhatsAppOrder = (
  orderId: string,
  items: Array<{
    product: Product;
    flavor: string;
    quantity: number;
    unitPrice: number;
  }>,
  grandTotal: number,
  deliveryFee: number,
  shipMethod: string
): void => {
  sendEvent('purchase', {
    transaction_id: orderId,
    currency: 'USD',
    value: Number(grandTotal.toFixed(2)),
    shipping: Number(deliveryFee.toFixed(2)),
    shipping_tier: shipMethod,
    items: items.map((item) => ({
      item_id: item.product.id,
      item_name: item.product.name,
      item_brand: item.product.brand,
      item_category: item.product.cat,
      item_variant: item.flavor,
      price: item.unitPrice,
      quantity: item.quantity,
    })),
  });
};

export const trackWhatsAppClick = (location: string): void => {
  sendEvent('generate_lead', {
    event_category: 'WhatsApp Dispatch',
    event_label: location,
  });
};

export const trackCategoryFilter = (category: string): void => {
  sendEvent('select_content', {
    content_type: 'category',
    item_id: category,
  });
};
