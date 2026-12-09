import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  SeoPageConfig,
  SeoGlobalSettings,
  loadSeoStateSync,
  loadSeoStateAsync,
} from '../../services/seoService';
import { initGoogleAnalytics, trackPageViewGA4 } from '../../services/googleAnalyticsService';

const PRIVATE_PREFIXES = ['/admin', '/traveler', '/buddy', '/login', '/register'];

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string): void {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (hreflang) el.hreflang = hreflang;
    document.head.appendChild(el);
  }
  el.href = href;
}

export const SeoHead: React.FC = () => {
  const location = useLocation();
  const { language } = useApp();
  const [seoState, setSeoState] = useState<{
    pages: Record<string, SeoPageConfig>;
    settings: SeoGlobalSettings;
  }>(() => loadSeoStateSync());

  useEffect(() => {
    loadSeoStateAsync().then((loaded) => setSeoState(loaded));
    const handleUpdate = () => setSeoState(loadSeoStateSync());
    window.addEventListener('tob_seo_updated', handleUpdate);
    return () => window.removeEventListener('tob_seo_updated', handleUpdate);
  }, []);

  useEffect(() => {
    initGoogleAnalytics(seoState.settings);
  }, [seoState.settings]);

  useEffect(() => {
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const isPrivate = PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
    const baseUrl = seoState.settings.siteUrl.replace(/\/+$/, '');

    // Find exact matching SEO config
    const matched = Object.values(seoState.pages).find((p) => {
      const normalized = p.routePath.replace(/\/+$/, '') || '/';
      return normalized === pathname;
    });

    const fallbackTitle = isPrivate
      ? 'TravelOnBuddy Portal'
      : 'TravelOnBuddy – Find Your Local Travel Buddy in Varanasi & Jaipur';
    const fallbackDesc =
      'Connect with verified local Travel Buddies in Varanasi and Jaipur for safe, authentic sightseeing and cultural experiences.';

    const title = isPrivate
      ? fallbackTitle
      : language === 'HI' && matched?.titleHi
      ? matched.titleHi
      : matched?.titleEn || fallbackTitle;

    const description = isPrivate
      ? 'Private TravelOnBuddy portal.'
      : language === 'HI' && matched?.descriptionHi
      ? matched.descriptionHi
      : matched?.descriptionEn || fallbackDesc;

    const canonical = matched?.canonicalUrl || `${baseUrl}${pathname === '/' ? '/' : pathname}`;
    const robots = isPrivate ? 'noindex,nofollow' : matched?.robotsDirective || 'index,follow';
    const ogTitle = matched?.ogTitle || title;
    const ogDescription = matched?.ogDescription || description;
    const rawOgImage = matched?.ogImage || '';
    const ogImage =
      rawOgImage && !/^(https?:)?\/\//i.test(rawOgImage) && !rawOgImage.startsWith('data:')
        ? `${baseUrl}/${rawOgImage.replace(/^(\.\/|\/)+/, '')}`
        : rawOgImage;

    document.documentElement.lang = language === 'HI' ? 'hi' : 'en';
    document.title = title;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);

    if (seoState.settings.gscVerificationCode) {
      upsertMeta('name', 'google-site-verification', seoState.settings.gscVerificationCode);
    }

    // Open Graph & Twitter Card
    upsertMeta('property', 'og:type', matched?.schemaType === 'Article' ? 'article' : 'website');
    upsertMeta('property', 'og:site_name', 'TravelOnBuddy');
    upsertMeta('property', 'og:title', ogTitle);
    upsertMeta('property', 'og:description', ogDescription);
    upsertMeta('property', 'og:url', canonical);
    if (ogImage) upsertMeta('property', 'og:image', ogImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', ogTitle);
    upsertMeta('name', 'twitter:description', ogDescription);
    if (ogImage) upsertMeta('name', 'twitter:image', ogImage);

    // Canonical + Multilingual hreflang annotations
    if (!isPrivate) {
      upsertLink('canonical', canonical);
      const cleanBasePath = `${baseUrl}${pathname === '/' ? '/' : pathname}`;
      upsertLink('alternate', cleanBasePath, 'en');
      upsertLink('alternate', `${cleanBasePath}?lang=hi`, 'hi');
      upsertLink('alternate', cleanBasePath, 'x-default');
    }

    // Valid JSON-LD Structured Data (Zero fake ratings or unverified addresses)
    const existingLd = document.getElementById('tob-jsonld-schema');
    if (existingLd) existingLd.remove();

    if (!isPrivate) {
      const breadcrumbItems = [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      ];
      if (pathname !== '/') {
        breadcrumbItems.push({
          '@type': 'ListItem',
          position: 2,
          name: title.split('|')[0].trim(),
          item: canonical,
        });
      }

      const graph: Record<string, unknown>[] = [
        {
          '@type': 'Organization',
          name: 'TravelOnBuddy',
          url: `${baseUrl}/`,
          logo: `${baseUrl}/logo.png`,
        },
        {
          '@type': 'WebSite',
          name: 'TravelOnBuddy',
          url: `${baseUrl}/`,
        },
        {
          '@type': matched?.schemaType || 'WebPage',
          name: title,
          description,
          url: canonical,
          inLanguage: language === 'HI' ? 'hi' : 'en',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems,
        },
      ];

      const script = document.createElement('script');
      script.id = 'tob-jsonld-schema';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
      document.head.appendChild(script);

      trackPageViewGA4(pathname, title, seoState.settings);
    }
  }, [location.pathname, language, seoState]);

  return null;
};
