import { SeoGlobalSettings } from './seoService';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __tobGaLoaded?: string;
  }
}

/**
 * Injects Google Analytics 4 (or Google Tag Manager) once when configured via env or Admin SEO Settings.
 */
export function initGoogleAnalytics(settings: SeoGlobalSettings): void {
  const gaId = settings.ga4MeasurementId?.trim();
  if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId)) return;
  if (window.__tobGaLoaded === gaId) return;

  window.__tobGaLoaded = gaId;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', gaId, { anonymize_ip: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(script);
}

export function trackPageViewGA4(path: string, title: string, settings: SeoGlobalSettings): void {
  if (!settings.ga4MeasurementId || typeof window.gtag !== 'function') return;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_title: title,
  });
}

export function trackSeoConversionEvent(
  eventName: 'destination_visit' | 'buddy_search' | 'booking_submit' | 'contact_submit' | 'booking_confirmed',
  params: Record<string, string | number> = {}
): void {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}
