export type AnalyticsEventName =
  | 'cta_click'
  | 'select_collection'
  | 'view_item'
  | 'add_to_cart'
  | 'lead_newsletter_submit'
  | 'lead_newsletter_success'
  | 'lead_newsletter_error'
  | 'lead_restock_alert'
  | 'open_wholesale_modal'
  | 'select_comparison_product'
  | 'faq_toggle';

export type AnalyticsPayload = Record<string, string | number | boolean | undefined>;

interface AnalyticsWindow extends Window {
  dataLayer?: Array<Record<string, unknown>>;
  gtag?: (command: 'event', eventName: string, params?: Record<string, unknown>) => void;
  plausible?: (eventName: string, options?: { props?: Record<string, unknown> }) => void;
}

/**
 * Privacy-safe, zero-dependency analytics dispatcher.
 * Forwards conversion and engagement events to GTM (dataLayer), GA4 (gtag),
 * Plausible, and a standard CustomEvent ("atlasbotany:analytics") for any listener.
 */
export function trackEvent(event: AnalyticsEventName, payload: AnalyticsPayload = {}): void {
  if (typeof window === 'undefined') return;
  const cleanPayload: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) cleanPayload[key] = value;
  }
  const win = window as AnalyticsWindow;
  try {
    if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({ event, ...cleanPayload });
    }
    if (typeof win.gtag === 'function') {
      win.gtag('event', event, cleanPayload);
    }
    if (typeof win.plausible === 'function') {
      win.plausible(event, { props: cleanPayload });
    }
    window.dispatchEvent(
      new CustomEvent('atlasbotany:analytics', {
        detail: { event, ...cleanPayload, timestamp: Date.now() },
      })
    );
  } catch {
    // Analytics must never interrupt storefront interactions
  }
}
