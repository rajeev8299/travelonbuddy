import { IMAGES } from '../assets/images';
import { DESTINATIONS_DATA } from '../data/mockData';
import { TRAVEL_GUIDES_DATA } from '../data/travelGuidesData';
import { supabase, isSupabaseConfigured } from './supabase';

export interface SeoPageConfig {
  id: string;
  routePath: string;
  slug: string;
  pageType: 'core' | 'destination' | 'guide' | 'event';
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  focusKeyword: string;
  secondaryKeywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  imageAlt: string;
  robotsDirective: 'index,follow' | 'noindex,nofollow' | 'noindex,follow';
  schemaType: string;
  updatedBy: string;
  updatedAt: string;
}

export interface SeoGlobalSettings {
  siteUrl: string;
  ga4MeasurementId: string;
  gtmId: string;
  gscVerificationCode: string;
  lastAuditAt: string;
}

export interface SeoAuditIssue {
  pageId: string;
  routePath: string;
  severity: 'error' | 'warning';
  message: string;
}

const STORAGE_SEO_PAGES_KEY = 'tob_seo_pages_v1';
const STORAGE_SEO_SETTINGS_KEY = 'tob_seo_settings_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const DEFAULT_SITE_URL = 'https://travelonbuddy.com';

export function buildDefaultSeoPages(siteUrl = DEFAULT_SITE_URL): Record<string, SeoPageConfig> {
  const base = siteUrl.replace(/\/+$/, '');
  const now = new Date().toISOString();

  const list: SeoPageConfig[] = [
    {
      id: 'core.home',
      routePath: '/',
      slug: '',
      pageType: 'core',
      titleEn: 'TravelOnBuddy – Find Your Local Travel Buddy in Varanasi & Jaipur',
      titleHi: 'TravelOnBuddy – वाराणसी और जयपुर में अपना स्थानीय ट्रैवल बडी खोजें',
      descriptionEn:
        'Connect with verified local Travel Buddies in Varanasi and Jaipur for safe, authentic sightseeing, cultural walks, ghats, forts, and local food experiences.',
      descriptionHi:
        'वाराणसी और जयपुर में सुरक्षित, प्रामाणिक दर्शनीय स्थलों, सांस्कृतिक सैर और स्थानीय अनुभवों के लिए सत्यापित ट्रैवल बडी से जुड़ें।',
      focusKeyword: 'Travel Buddy',
      secondaryKeywords: 'Local Travel Guide, Varanasi Travel Buddy, Jaipur Travel Buddy, Explore India',
      canonicalUrl: `${base}/`,
      ogTitle: 'TravelOnBuddy – Travel Together. Travel Safer.',
      ogDescription:
        'Trusted local travel companions in Varanasi and Jaipur for mindful, safe, and authentic heritage exploration.',
      ogImage: IMAGES.heroVaranasiDashashwamedh,
      imageAlt: 'Dashashwamedh Ghat & River Ganga in Varanasi',
      robotsDirective: 'index,follow',
      schemaType: 'WebSite',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'destination.varanasi',
      routePath: '/destinations/varanasi',
      slug: 'varanasi',
      pageType: 'destination',
      titleEn: 'Explore Varanasi with a Local Travel Buddy | TravelOnBuddy',
      titleHi: 'स्थानीय ट्रैवल बडी के साथ वाराणसी घूमने का अनुभव | TravelOnBuddy',
      descriptionEn:
        'Discover Varanasi ghats, Kashi Vishwanath Dham, evening Ganga Aarti, Sarnath, and Banarasi street food with a verified local Varanasi Travel Buddy.',
      descriptionHi:
        'सत्यापित स्थानीय ट्रैवल बडी के साथ वाराणसी के घाट, काशी विश्वनाथ धाम, गंगा आरती और बनारसी व्यंजनों का आनंद लें।',
      focusKeyword: 'Varanasi Travel Buddy',
      secondaryKeywords: 'Local Guide in Varanasi, Varanasi Sightseeing, Places to Visit in Varanasi, Ganga Aarti',
      canonicalUrl: `${base}/destinations/varanasi`,
      ogTitle: 'Explore Varanasi with a Local Travel Buddy | TravelOnBuddy',
      ogDescription: 'Plan safe, authentic Varanasi sightseeing across Assi Ghat, Dashashwamedh Ghat, and Sarnath.',
      ogImage: IMAGES.dashashwamedhGhat,
      imageAlt: 'Dashashwamedh Ghat Varanasi riverfront',
      robotsDirective: 'index,follow',
      schemaType: 'TouristAttraction',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'destination.jaipur',
      routePath: '/destinations/jaipur',
      slug: 'jaipur',
      pageType: 'destination',
      titleEn: 'Explore Jaipur with a Local Travel Buddy | TravelOnBuddy',
      titleHi: 'स्थानीय ट्रैवल बडी के साथ जयपुर घूमने का अनुभव | TravelOnBuddy',
      descriptionEn:
        'Explore Jaipur’s Hawa Mahal, Amber Fort, City Palace, Jantar Mantar, and Pink City bazaars with a verified local Jaipur Travel Buddy.',
      descriptionHi:
        'सत्यापित जयपुर ट्रैवल बडी के साथ हवा महल, आमेर किला, सिटी पैलेस और जंतर मंतर की सैर करें।',
      focusKeyword: 'Jaipur Travel Buddy',
      secondaryKeywords: 'Local Guide in Jaipur, Jaipur Sightseeing, Hawa Mahal, Amber Fort, Jaipur Food',
      canonicalUrl: `${base}/destinations/jaipur`,
      ogTitle: 'Explore Jaipur with a Local Travel Buddy | TravelOnBuddy',
      ogDescription: 'Discover Pink City forts, heritage bazaars, and Rajasthani food with a trusted Jaipur companion.',
      ogImage: IMAGES.amberFort,
      imageAlt: 'Amber Fort in Jaipur, Rajasthan',
      robotsDirective: 'index,follow',
      schemaType: 'TouristAttraction',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.destinations',
      routePath: '/destinations',
      slug: 'destinations',
      pageType: 'core',
      titleEn: 'Varanasi & Jaipur Destinations Directory | TravelOnBuddy',
      titleHi: 'वाराणसी और जयपुर गंतव्य निर्देशिका | TravelOnBuddy',
      descriptionEn:
        'Browse curated heritage destinations, sacred ghats, historic forts, and cultural landmarks in Varanasi and Jaipur.',
      descriptionHi: 'वाराणसी और जयपुर के प्रमुख ऐतिहासिक स्थलों, घाटों और किलों की जानकारी देखें।',
      focusKeyword: 'Places to visit in Varanasi and Jaipur',
      secondaryKeywords: 'Varanasi destinations, Jaipur destinations, Assi Ghat, Amber Fort',
      canonicalUrl: `${base}/destinations`,
      ogTitle: 'Varanasi & Jaipur Destinations | TravelOnBuddy',
      ogDescription: 'Explore verified heritage landmarks across Varanasi and Jaipur.',
      ogImage: IMAGES.kashiVishwanath,
      imageAlt: 'Kashi Vishwanath Dham Varanasi',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.buddies',
      routePath: '/buddies',
      slug: 'buddies',
      pageType: 'core',
      titleEn: 'Find a Local Travel Buddy in Varanasi & Jaipur | TravelOnBuddy',
      titleHi: 'वाराणसी और जयपुर में स्थानीय ट्रैवल बडी खोजें | TravelOnBuddy',
      descriptionEn:
        'Browse verified local Travel Buddies in Varanasi and Jaipur by language, heritage expertise, and cultural walk specialties.',
      descriptionHi: 'भाषा और सांस्कृतिक विशेषज्ञता के आधार पर सत्यापित ट्रैवल बडी चुनें।',
      focusKeyword: 'Find a Local Travel Buddy',
      secondaryKeywords: 'Varanasi companion, Jaipur local guide, verified travel buddy',
      canonicalUrl: `${base}/buddies`,
      ogTitle: 'Find a Local Travel Buddy in Varanasi & Jaipur',
      ogDescription: 'Connect with verified, culturally knowledgeable companions in Varanasi and Jaipur.',
      ogImage: IMAGES.buddy1,
      imageAlt: 'Verified TravelOnBuddy local companion',
      robotsDirective: 'index,follow',
      schemaType: 'Service',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.about',
      routePath: '/about',
      slug: 'about',
      pageType: 'core',
      titleEn: 'About TravelOnBuddy | Travel Together, Travel Safer.',
      titleHi: 'TravelOnBuddy के बारे में | साथ यात्रा करें, सुरक्षित यात्रा करें',
      descriptionEn:
        'Learn how TravelOnBuddy pairs travelers with verified local companions in Varanasi and Jaipur for respectful, transparent, and safe exploration.',
      descriptionHi: 'जानें कि TravelOnBuddy कैसे यात्रियों को सत्यापित स्थानीय साथियों से जोड़ता है।',
      focusKeyword: 'About TravelOnBuddy',
      secondaryKeywords: 'Travel Together Travel Safer, local companion platform',
      canonicalUrl: `${base}/about`,
      ogTitle: 'About TravelOnBuddy | Travel Together, Travel Safer.',
      ogDescription: 'Our mission for safe, authentic local companionship in India.',
      ogImage: IMAGES.subahEBanaras,
      imageAlt: 'Subah-e-Banaras morning riverfront',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.contact',
      routePath: '/contact',
      slug: 'contact',
      pageType: 'core',
      titleEn: 'Contact TravelOnBuddy | Travel Assistance',
      titleHi: 'TravelOnBuddy से संपर्क करें | यात्रा सहायता',
      descriptionEn:
        'Reach the TravelOnBuddy support and operations team for trip planning questions, senior traveler assistance, or companion enquiries.',
      descriptionHi: 'यात्रा सहायता, पूछताछ और सहयोग के लिए TravelOnBuddy टीम से संपर्क करें।',
      focusKeyword: 'Contact TravelOnBuddy',
      secondaryKeywords: 'Travel assistance Varanasi, Jaipur travel support',
      canonicalUrl: `${base}/contact`,
      ogTitle: 'Contact TravelOnBuddy | Travel Assistance',
      ogDescription: 'Get direct support for your Varanasi or Jaipur travel buddy inquiry.',
      ogImage: IMAGES.varanasiGhatsPanorama,
      imageAlt: 'Morning riverfront ghats and wooden boats in Varanasi',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.book',
      routePath: '/book',
      slug: 'book',
      pageType: 'core',
      titleEn: 'Book a Local Travel Buddy | TravelOnBuddy',
      titleHi: 'स्थानीय ट्रैवल बडी बुक करें | TravelOnBuddy',
      descriptionEn:
        'Reserve your verified Travel Buddy in Varanasi or Jaipur with custom dates, pickup point, and preferred language.',
      descriptionHi: 'अपनी पसंदीदा तारीखों और भाषा के साथ वाराणसी या जयपुर में ट्रैवल बडी बुक करें।',
      focusKeyword: 'Book a Local Travel Buddy',
      secondaryKeywords: 'Book Varanasi guide, Book Jaipur buddy',
      canonicalUrl: `${base}/book`,
      ogTitle: 'Book a Local Travel Buddy | TravelOnBuddy',
      ogDescription: 'Simple 5-step companion booking for Varanasi and Jaipur.',
      ogImage: IMAGES.heroBoatMorning,
      imageAlt: 'Morning boat ride on the Ganges in Varanasi',
      robotsDirective: 'index,follow',
      schemaType: 'Service',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.experiences',
      routePath: '/experiences',
      slug: 'experiences',
      pageType: 'core',
      titleEn: 'Curated Cultural Experiences in Varanasi & Jaipur | TravelOnBuddy',
      titleHi: 'वाराणसी और जयपुर के सांस्कृतिक अनुभव | TravelOnBuddy',
      descriptionEn:
        'Explore sunrise boat rides, heritage temple walks, Banarasi weaving workshops, and Pink City cultural immersions.',
      descriptionHi: 'सूर्योदय नौका विहार, मंदिर सैर और सांस्कृतिक अनुभवों का अन्वेषण करें।',
      focusKeyword: 'Varanasi cultural experiences',
      secondaryKeywords: 'Jaipur cultural walks, Subah-e-Banaras, street food tour',
      canonicalUrl: `${base}/experiences`,
      ogTitle: 'Cultural Experiences in Varanasi & Jaipur | TravelOnBuddy',
      ogDescription: 'Handcrafted local immersions led by verified companions.',
      ogImage: IMAGES.banarasiWeaving,
      imageAlt: 'Banarasi silk weaving workshop',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.events',
      routePath: '/events',
      slug: 'events',
      pageType: 'event',
      titleEn: 'Festivals & Cultural Events in Varanasi & Jaipur | TravelOnBuddy',
      titleHi: 'वाराणसी और जयपुर के त्योहार और उत्सव | TravelOnBuddy',
      descriptionEn:
        'Stay updated on Dev Deepawali, Ganga Mahotsav, Jaipur Literature Festival, and seasonal cultural events.',
      descriptionHi: 'देव दीपावली, गंगा महोत्सव और जयपुर के प्रमुख उत्सवों की जानकारी प्राप्त करें।',
      focusKeyword: 'Varanasi and Jaipur festivals',
      secondaryKeywords: 'Dev Deepawali, Ganga Aarti events, Jaipur cultural calendar',
      canonicalUrl: `${base}/events`,
      ogTitle: 'Festivals & Cultural Events | TravelOnBuddy',
      ogDescription: 'Verified festival calendar for Varanasi and Jaipur.',
      ogImage: IMAGES.gangaAartiEvening,
      imageAlt: 'Evening Ganga Aarti festival in Varanasi',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.guides',
      routePath: '/travel-guides',
      slug: 'travel-guides',
      pageType: 'guide',
      titleEn: 'Varanasi & Jaipur Travel Guides & Local Tips | TravelOnBuddy',
      titleHi: 'वाराणसी और जयपुर यात्रा गाइड और स्थानीय सुझाव | TravelOnBuddy',
      descriptionEn:
        'Read original local travel guides for Varanasi and Jaipur covering ghats, Ganga Aarti, forts, street food, and shopping.',
      descriptionHi: 'वाराणसी और जयपुर के घाटों, किलों, भोजन और शॉपिंग के लिए उपयोगी गाइड पढ़ें।',
      focusKeyword: 'Varanasi and Jaipur travel guides',
      secondaryKeywords: 'Varanasi Ganga Aarti guide, Jaipur food guide, best time to visit Varanasi',
      canonicalUrl: `${base}/travel-guides`,
      ogTitle: 'Varanasi & Jaipur Travel Guides | TravelOnBuddy',
      ogDescription: 'Practical, original local guides for traveling safely in Varanasi and Jaipur.',
      ogImage: IMAGES.varanasiGhatsPanorama,
      imageAlt: 'Varanasi riverside sunrise and ghats',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.safety',
      routePath: '/safety',
      slug: 'safety',
      pageType: 'core',
      titleEn: 'Traveler Safety & Companion Verification Standards | TravelOnBuddy',
      titleHi: 'यात्री सुरक्षा और साथी सत्यापन मानक | TravelOnBuddy',
      descriptionEn:
        'Learn about TravelOnBuddy’s multi-step companion verification, transparent pricing, and on-ground traveler safety protocols.',
      descriptionHi: 'TravelOnBuddy की साथी सत्यापन और यात्री सुरक्षा प्रक्रियाओं के बारे में जानें।',
      focusKeyword: 'Traveler safety Varanasi Jaipur',
      secondaryKeywords: 'Verified travel buddy, safe solo travel India',
      canonicalUrl: `${base}/safety`,
      ogTitle: 'Traveler Safety & Verification | TravelOnBuddy',
      ogDescription: 'How we verify every Travel Buddy for safe, stress-free journeys.',
      ogImage: IMAGES.assiGhat,
      imageAlt: 'Assi Ghat Varanasi',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'core.faqs',
      routePath: '/faqs',
      slug: 'faqs',
      pageType: 'core',
      titleEn: 'Frequently Asked Questions | TravelOnBuddy',
      titleHi: 'अक्सर पूछे जाने वाले प्रश्न | TravelOnBuddy',
      descriptionEn:
        'Find answers on booking a Travel Buddy, companion verification, languages, pricing transparency, and cancellation policies.',
      descriptionHi: 'ट्रैवल बडी बुकिंग, सत्यापन और रद्दीकरण नीतियों से जुड़े सवालों के जवाब।',
      focusKeyword: 'TravelOnBuddy FAQs',
      secondaryKeywords: 'Travel buddy booking questions, Varanasi guide FAQ',
      canonicalUrl: `${base}/faqs`,
      ogTitle: 'FAQs | TravelOnBuddy',
      ogDescription: 'Answers to common traveler and companion questions.',
      ogImage: IMAGES.varanasiGhatsPanorama,
      imageAlt: 'Varanasi ghat landscape along the Ganga',
      robotsDirective: 'index,follow',
      schemaType: 'WebPage',
      updatedBy: 'System Default',
      updatedAt: now,
    },
  ];

  // Auto-register individual Destinations
  for (const dest of DESTINATIONS_DATA) {
    list.push({
      id: `destination.${dest.id}`,
      routePath: `/destinations/${dest.id}`,
      slug: dest.id,
      pageType: 'destination',
      titleEn: `${dest.name} Guide & Local Buddy | TravelOnBuddy`,
      titleHi: `${dest.hindiName || dest.name} गाइड | TravelOnBuddy`,
      descriptionEn: `${dest.tagline}. ${dest.description}`.slice(0, 158),
      descriptionHi: `${dest.hindiName || dest.name} — वाराणसी/जयपुर यात्रा मार्गदर्शन।`,
      focusKeyword: dest.name,
      secondaryKeywords: `${dest.category}, ${dest.location}`,
      canonicalUrl: `${base}/destinations/${dest.id}`,
      ogTitle: `${dest.name} | TravelOnBuddy`,
      ogDescription: dest.tagline,
      ogImage: dest.coverImage,
      imageAlt: `${dest.name} — ${dest.location}`,
      robotsDirective: 'index,follow',
      schemaType: 'TouristAttraction',
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Auto-register Travel Guides
  for (const guide of TRAVEL_GUIDES_DATA) {
    list.push({
      id: `guide.${guide.slug}`,
      routePath: `/travel-guides/${guide.slug}`,
      slug: guide.slug,
      pageType: 'guide',
      titleEn: guide.seoTitle,
      titleHi: `${guide.titleHi} | TravelOnBuddy`,
      descriptionEn: guide.metaDescription,
      descriptionHi: guide.metaDescription,
      focusKeyword: guide.focusKeyword,
      secondaryKeywords: `${guide.city} travel guide, ${guide.city} sightseeing`,
      canonicalUrl: `${base}/travel-guides/${guide.slug}`,
      ogTitle: guide.seoTitle,
      ogDescription: guide.metaDescription,
      ogImage: guide.coverImage,
      imageAlt: guide.imageAlt,
      robotsDirective: 'index,follow',
      schemaType: 'Article',
      updatedBy: 'System Default',
      updatedAt: guide.updatedAt,
    });
  }

  const map: Record<string, SeoPageConfig> = {};
  for (const item of list) {
    map[item.id] = item;
  }
  return map;
}

export function getDefaultSeoSettings(): SeoGlobalSettings {
  return {
    siteUrl: DEFAULT_SITE_URL,
    ga4MeasurementId: import.meta.env.VITE_GA_MEASUREMENT_ID || '',
    gtmId: import.meta.env.VITE_GTM_ID || '',
    gscVerificationCode: import.meta.env.VITE_GSC_VERIFICATION || '',
    lastAuditAt: new Date().toISOString(),
  };
}

export function loadSeoStateSync(): { pages: Record<string, SeoPageConfig>; settings: SeoGlobalSettings } {
  const settings = { ...getDefaultSeoSettings() };
  try {
    const rawSettings = localStorage.getItem(STORAGE_SEO_SETTINGS_KEY);
    if (rawSettings) {
      Object.assign(settings, JSON.parse(rawSettings));
    }
  } catch {
    // ignore
  }

  const pages = buildDefaultSeoPages(settings.siteUrl);
  try {
    const rawPages = localStorage.getItem(STORAGE_SEO_PAGES_KEY);
    if (rawPages) {
      const parsed = JSON.parse(rawPages) as Record<string, Partial<SeoPageConfig>>;
      for (const [id, patch] of Object.entries(parsed)) {
        if (pages[id]) {
          pages[id] = { ...pages[id], ...patch };
        }
      }
    }
  } catch {
    // ignore
  }

  return { pages, settings };
}

export async function loadSeoStateAsync(): Promise<{ pages: Record<string, SeoPageConfig>; settings: SeoGlobalSettings }> {
  const state = loadSeoStateSync();

  if (isSupabaseConfigured()) {
    try {
      const [{ data: pgRows }, { data: setRow }] = await Promise.all([
        supabase.from('seo_pages').select('*'),
        supabase.from('seo_settings').select('*').eq('id', 'default').single(),
      ]);
      if (setRow) {
        state.settings.siteUrl = setRow.site_url || state.settings.siteUrl;
        state.settings.ga4MeasurementId = setRow.ga4_measurement_id || state.settings.ga4MeasurementId;
        state.settings.gtmId = setRow.gtm_id || state.settings.gtmId;
        state.settings.gscVerificationCode = setRow.gsc_verification_code || state.settings.gscVerificationCode;
        state.settings.lastAuditAt = setRow.last_audit_at || state.settings.lastAuditAt;
      }
      if (Array.isArray(pgRows)) {
        for (const row of pgRows) {
          if (state.pages[row.id]) {
            state.pages[row.id] = {
              ...state.pages[row.id],
              routePath: row.route_path,
              slug: row.slug,
              titleEn: row.title_en,
              titleHi: row.title_hi || state.pages[row.id].titleHi,
              descriptionEn: row.description_en,
              descriptionHi: row.description_hi || state.pages[row.id].descriptionHi,
              focusKeyword: row.focus_keyword || '',
              secondaryKeywords: row.secondary_keywords || '',
              canonicalUrl: row.canonical_url,
              ogTitle: row.og_title || row.title_en,
              ogDescription: row.og_description || row.description_en,
              ogImage: row.og_image || state.pages[row.id].ogImage,
              imageAlt: row.image_alt || state.pages[row.id].imageAlt,
              robotsDirective: row.robots_directive || 'index,follow',
              schemaType: row.schema_type || 'WebPage',
              updatedBy: row.updated_by || 'Admin',
              updatedAt: row.updated_at || state.pages[row.id].updatedAt,
            };
          }
        }
      }
    } catch {
      // ignore offline
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/seo/pages`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.pages)) {
        for (const row of json.pages) {
          if (state.pages[row.id]) {
            state.pages[row.id] = {
              ...state.pages[row.id],
              titleEn: row.title_en,
              titleHi: row.title_hi || state.pages[row.id].titleHi,
              descriptionEn: row.description_en,
              descriptionHi: row.description_hi || state.pages[row.id].descriptionHi,
              focusKeyword: row.focus_keyword || '',
              secondaryKeywords: row.secondary_keywords || '',
              canonicalUrl: row.canonical_url,
              ogTitle: row.og_title || row.title_en,
              ogDescription: row.og_description || row.description_en,
              ogImage: row.og_image || state.pages[row.id].ogImage,
              imageAlt: row.image_alt || state.pages[row.id].imageAlt,
              robotsDirective: row.robots_directive || 'index,follow',
              schemaType: row.schema_type || 'WebPage',
              updatedBy: row.updated_by || 'Admin',
              updatedAt: row.updated_at || state.pages[row.id].updatedAt,
            };
          }
        }
      }
      if (json.settings) {
        state.settings.siteUrl = json.settings.site_url || state.settings.siteUrl;
        state.settings.ga4MeasurementId = json.settings.ga4_measurement_id || state.settings.ga4MeasurementId;
        state.settings.gtmId = json.settings.gtm_id || state.settings.gtmId;
        state.settings.gscVerificationCode = json.settings.gsc_verification_code || state.settings.gscVerificationCode;
      }
    }
  } catch {
    // ignore offline
  }

  return state;
}

export async function saveSeoPageConfig(config: SeoPageConfig, adminEmail: string): Promise<SeoPageConfig> {
  const next: SeoPageConfig = {
    ...config,
    updatedBy: adminEmail,
    updatedAt: new Date().toISOString(),
  };

  const { pages } = loadSeoStateSync();
  pages[next.id] = next;
  try {
    localStorage.setItem(STORAGE_SEO_PAGES_KEY, JSON.stringify(pages));
    window.dispatchEvent(new CustomEvent('tob_seo_updated'));
  } catch {
    // ignore
  }

  if (isSupabaseConfigured()) {
    try {
      await supabase.from('seo_pages').upsert([
        {
          id: next.id,
          route_path: next.routePath,
          slug: next.slug,
          page_type: next.pageType,
          title_en: next.titleEn,
          title_hi: next.titleHi,
          description_en: next.descriptionEn,
          description_hi: next.descriptionHi,
          focus_keyword: next.focusKeyword,
          secondary_keywords: next.secondaryKeywords,
          canonical_url: next.canonicalUrl,
          og_title: next.ogTitle,
          og_description: next.ogDescription,
          og_image: next.ogImage,
          image_alt: next.imageAlt,
          robots_directive: next.robotsDirective,
          schema_type: next.schemaType,
          updated_by: adminEmail,
          updated_at: next.updatedAt,
        },
      ]);
    } catch {
      // ignore
    }
  }

  const token = localStorage.getItem('tob_api_token');
  if (token) {
    try {
      await fetch(`${API_BASE}/api/seo/admin/pages/${encodeURIComponent(next.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(next),
      });
    } catch {
      // ignore
    }
  }

  return next;
}

export async function saveSeoGlobalSettings(settings: SeoGlobalSettings, adminEmail: string): Promise<SeoGlobalSettings> {
  const next: SeoGlobalSettings = {
    ...settings,
    lastAuditAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_SEO_SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('tob_seo_updated'));
  } catch {
    // ignore
  }

  if (isSupabaseConfigured()) {
    try {
      await supabase.from('seo_settings').upsert([
        {
          id: 'default',
          site_url: next.siteUrl,
          ga4_measurement_id: next.ga4MeasurementId,
          gtm_id: next.gtmId,
          gsc_verification_code: next.gscVerificationCode,
          last_audit_at: next.lastAuditAt,
          updated_by: adminEmail,
        },
      ]);
    } catch {
      // ignore
    }
  }

  const token = localStorage.getItem('tob_api_token');
  if (token) {
    try {
      await fetch(`${API_BASE}/api/seo/admin/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(next),
      });
    } catch {
      // ignore
    }
  }

  return next;
}

/**
 * Runs an automated SEO quality & compliance audit across all registered pages.
 */
export function runSeoAudit(pages: Record<string, SeoPageConfig>): {
  totalIndexable: number;
  missingMetadataCount: number;
  duplicateMetadataCount: number;
  warningCount: number;
  issues: SeoAuditIssue[];
} {
  const list = Object.values(pages);
  const issues: SeoAuditIssue[] = [];
  const seenTitles = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();

  let totalIndexable = 0;
  let missingMetadataCount = 0;
  let duplicateMetadataCount = 0;

  for (const page of list) {
    if (page.robotsDirective.startsWith('index')) {
      totalIndexable++;
    }

    const title = page.titleEn.trim();
    const desc = page.descriptionEn.trim();

    if (!title) {
      missingMetadataCount++;
      issues.push({ pageId: page.id, routePath: page.routePath, severity: 'error', message: 'Missing SEO Title' });
    } else if (title.length < 20 || title.length > 68) {
      issues.push({
        pageId: page.id,
        routePath: page.routePath,
        severity: 'warning',
        message: `Title length (${title.length} chars) outside ideal 20–68 char range`,
      });
    }

    if (!desc) {
      missingMetadataCount++;
      issues.push({ pageId: page.id, routePath: page.routePath, severity: 'error', message: 'Missing Meta Description' });
    } else if (desc.length < 50 || desc.length > 165) {
      issues.push({
        pageId: page.id,
        routePath: page.routePath,
        severity: 'warning',
        message: `Meta description (${desc.length} chars) outside ideal 50–165 char range`,
      });
    }

    if (title && seenTitles.has(title.toLowerCase())) {
      duplicateMetadataCount++;
      issues.push({
        pageId: page.id,
        routePath: page.routePath,
        severity: 'error',
        message: `Duplicate title shared with ${seenTitles.get(title.toLowerCase())}`,
      });
    } else if (title) {
      seenTitles.set(title.toLowerCase(), page.routePath);
    }

    if (desc && seenDescriptions.has(desc.toLowerCase())) {
      duplicateMetadataCount++;
      issues.push({
        pageId: page.id,
        routePath: page.routePath,
        severity: 'error',
        message: `Duplicate description shared with ${seenDescriptions.get(desc.toLowerCase())}`,
      });
    } else if (desc) {
      seenDescriptions.set(desc.toLowerCase(), page.routePath);
    }

    try {
      const parsed = new URL(page.canonicalUrl);
      if (parsed.protocol !== 'https:') {
        issues.push({ pageId: page.id, routePath: page.routePath, severity: 'error', message: 'Canonical URL must use HTTPS' });
      }
    } catch {
      issues.push({ pageId: page.id, routePath: page.routePath, severity: 'error', message: 'Invalid Canonical URL' });
    }

    if (!page.ogImage) {
      issues.push({ pageId: page.id, routePath: page.routePath, severity: 'warning', message: 'Missing Open Graph social image' });
    }
    if (!page.imageAlt) {
      issues.push({ pageId: page.id, routePath: page.routePath, severity: 'warning', message: 'Missing primary image alt text' });
    }
  }

  return {
    totalIndexable,
    missingMetadataCount,
    duplicateMetadataCount,
    warningCount: issues.length,
    issues,
  };
}
