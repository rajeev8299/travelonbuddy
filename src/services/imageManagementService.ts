import { IMAGES } from '../assets/images';
import { DESTINATIONS_DATA, TRAVEL_BUDDIES_DATA, EXPERIENCES_DATA, TESTIMONIALS_DATA } from '../data/mockData';
import { EVENTS_DATA } from '../data/eventsData';
import { TRAVEL_GUIDES_DATA } from '../data/travelGuidesData';
import { getAssetUrl } from '../utils/assetHelper';
import { supabase, isSupabaseConfigured } from './supabase';

export const IMAGE_SECTIONS = [
  'Hero Section',
  'Home Page',
  'About Section',
  'Buddy Section',
  'Destination Pages',
  'Varanasi Pages',
  'Jaipur Pages',
  'Travel Experiences',
  'Events & Festivals',
  'Packages',
  'Gallery',
  'Blog / Articles',
  'Testimonials',
  'Footer',
  'Other Website Sections',
] as const;

export type ImageSection = (typeof IMAGE_SECTIONS)[number];

export type ImageSourceType = 'default' | 'upload' | 'external_url';

export interface ManagedImageEntry {
  id: string;
  name: string;
  section: ImageSection;
  url: string;
  defaultUrl: string;
  previousUrl: string | null;
  sourceType: ImageSourceType;
  altText: string;
  title: string;
  objectPosition: string;
  objectFit: 'cover' | 'contain';
  brightness: number;
  overlayOpacity: number;
  isHero: boolean;
  usagePaths: string[];
  updatedBy: string;
  updatedAt: string;
}

export interface ImageAuditEntry {
  id: string;
  adminId: string;
  imageId: string;
  previousUrl: string | null;
  newUrl: string;
  actionType: 'UPLOAD' | 'EXTERNAL_URL' | 'METADATA' | 'RESTORE' | 'DELETE';
  createdAt: string;
}

const STORAGE_IMAGES_KEY = 'tob_managed_images_v1';
const STORAGE_AUDIT_KEY = 'tob_image_audit_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const DEPRECATED_EXTERNAL_URLS = new Set<string>([
  'https://images.unsplash.com/photo-1598977123418-454555ac1714',
  'https://images.unsplash.com/photo-1609946850785-5bcfd35b9b1f',
  'https://images.unsplash.com/photo-1600100397608-f010e425313a',
  'https://images.unsplash.com/photo-1561361513-2d000a50f0dc',
  'https://images.unsplash.com/photo-1548013146-72479768bada',
  'https://images.unsplash.com/photo-1582510003544-4d00b7f74220',
  'https://images.unsplash.com/photo-1544735716-392fe2489ffa',
  'https://images.unsplash.com/photo-1627894483216-2138af692e32',
  'https://images.unsplash.com/photo-1610030469983-98e550d693c',
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c',
  'https://images.unsplash.com/photo-1601050690597-df0568f70950',
  'https://images.unsplash.com/photo-1596176530529-78163a4f7af2',
  'https://images.unsplash.com/photo-1576092768241-dec231879fc3',
  'https://images.unsplash.com/photo-1596422846543-75c6fc197f07',
  'https://images.unsplash.com/photo-1609766857041-ed402ea8069a',
  'https://images.unsplash.com/photo-1599661046289-e31897846e41',
  'https://images.unsplash.com/photo-1477587458883-47145ed94245',
  'https://images.unsplash.com/photo-1524492412937-b28074a5d7da',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb',
]);

export function isDeprecatedOrStaleUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  const base = trimmed.split('?')[0];
  return DEPRECATED_EXTERNAL_URLS.has(base);
}

/**
 * Merges an incoming override row/patch safely onto a default catalog entry.
 * Prevents previous/deprecated default URLs in localStorage or DB from overriding verified defaults.
 */
export function mergeManagedImagePatch(
  defaultEntry: ManagedImageEntry,
  patch: Partial<ManagedImageEntry> & {
    previous_url?: string | null;
    source_type?: ImageSourceType;
    alt_text?: string;
    object_position?: string;
    object_fit?: 'cover' | 'contain';
    overlay_opacity?: number;
    updated_by?: string;
    updated_at?: string;
  },
  urlPrefixResolver?: (rawUrl: string) => string
): ManagedImageEntry {
  const sourceType = (patch.sourceType || patch.source_type || 'default') as ImageSourceType;
  const rawCandidateUrl = patch.url ? String(patch.url).trim() : '';
  const resolvedCandidate = rawCandidateUrl && urlPrefixResolver ? urlPrefixResolver(rawCandidateUrl) : rawCandidateUrl;

  const isCustomOverride =
    (sourceType === 'upload' || sourceType === 'external_url') &&
    resolvedCandidate !== '' &&
    !isDeprecatedOrStaleUrl(resolvedCandidate);

  const rawPrev = patch.previousUrl ?? patch.previous_url ?? null;
  const safePrev = rawPrev && !isDeprecatedOrStaleUrl(rawPrev) ? rawPrev : null;

  return {
    ...defaultEntry,
    url: isCustomOverride ? resolvedCandidate : defaultEntry.defaultUrl,
    defaultUrl: defaultEntry.defaultUrl,
    previousUrl: safePrev,
    sourceType: isCustomOverride ? sourceType : 'default',
    altText: patch.altText ?? patch.alt_text ?? defaultEntry.altText,
    title: patch.title ?? defaultEntry.title,
    objectPosition: patch.objectPosition || patch.object_position || defaultEntry.objectPosition,
    objectFit: (patch.objectFit || patch.object_fit) === 'contain' ? 'contain' : defaultEntry.objectFit,
    brightness: Number.isFinite(Number(patch.brightness)) ? Number(patch.brightness) : defaultEntry.brightness,
    overlayOpacity: Number.isFinite(Number(patch.overlayOpacity ?? patch.overlay_opacity))
      ? Number(patch.overlayOpacity ?? patch.overlay_opacity)
      : defaultEntry.overlayOpacity,
    updatedBy: isCustomOverride ? patch.updatedBy || patch.updated_by || defaultEntry.updatedBy : defaultEntry.updatedBy,
    updatedAt: isCustomOverride ? patch.updatedAt || patch.updated_at || defaultEntry.updatedAt : defaultEntry.updatedAt,
  };
}

/**
 * Builds the canonical catalog of all website images discovered across the codebase.
 */
export function buildDefaultImageCatalog(): Record<string, ManagedImageEntry> {
  const now = new Date().toISOString();
  const entries: ManagedImageEntry[] = [
    {
      id: 'hero.background',
      name: 'Main Hero Background (Dashashwamedh Ghat)',
      section: 'Hero Section',
      url: IMAGES.heroVaranasiDashashwamedh,
      defaultUrl: IMAGES.heroVaranasiDashashwamedh,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Dashashwamedh Ghat & River Ganga in Varanasi, India',
      title: 'Travel Together. Travel Safer. — Hero Background',
      objectPosition: 'center 58%',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0.55,
      isHero: true,
      usagePaths: ['/', 'HomePage Hero'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'home.sunrise_vista',
      name: 'Varanasi Ghats Panoramic Vista',
      section: 'Home Page',
      url: IMAGES.varanasiGhatsPanorama,
      defaultUrl: IMAGES.varanasiGhatsPanorama,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Sunrise over the Ganges ghats in Varanasi',
      title: 'Varanasi Sunrise Vista',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/', 'HomePage'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'about.feature',
      name: 'About Page Feature Photograph',
      section: 'About Section',
      url: IMAGES.subahEBanaras,
      defaultUrl: IMAGES.subahEBanaras,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Subah-e-Banaras Morning Life on Varanasi Ghats',
      title: 'Subah-e-Banaras Morning Heritage',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/about', 'AboutPage'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'brand.logo',
      name: 'Navbar & Portal Brand Logo',
      section: 'Other Website Sections',
      url: getAssetUrl('logo.png'),
      defaultUrl: getAssetUrl('logo.png'),
      previousUrl: null,
      sourceType: 'default',
      altText: 'TravelOnBuddy Logo',
      title: 'TravelOnBuddy Brand Mark',
      objectPosition: 'center center',
      objectFit: 'contain',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['Navbar', 'LoginPage', 'RegisterPage', 'Dashboards'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'footer.logo',
      name: 'Footer Brand Logo',
      section: 'Footer',
      url: getAssetUrl('logo.png'),
      defaultUrl: getAssetUrl('logo.png'),
      previousUrl: null,
      sourceType: 'default',
      altText: 'TravelOnBuddy Footer Logo',
      title: 'TravelOnBuddy Footer Logo',
      objectPosition: 'center center',
      objectFit: 'contain',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['Footer'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'gallery.aarti_evening',
      name: 'Evening Ganga Maha Aarti',
      section: 'Gallery',
      url: IMAGES.gangaAartiEvening,
      defaultUrl: IMAGES.gangaAartiEvening,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Evening Ganga Maha Aarti with multi-tiered brass lamps',
      title: 'Ganga Maha Aarti',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/destinations/dashashwamedh-ghat', 'Gallery'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'blog.banarasi_weaving',
      name: 'Madanpura Silk Weaving Story',
      section: 'Blog / Articles',
      url: IMAGES.banarasiWeaving,
      defaultUrl: IMAGES.banarasiWeaving,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Master weaver at Banarasi silk pit-loom',
      title: 'Banarasi Handloom Heritage',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/experiences', 'Articles'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'packages.pkg-varanasi-heritage',
      name: 'Package: Kashi Heritage & Vedic Awakening',
      section: 'Packages',
      url: IMAGES.heroVaranasiDashashwamedh,
      defaultUrl: IMAGES.heroVaranasiDashashwamedh,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Dashashwamedh Ghat riverfront in Varanasi for Kashi Heritage package',
      title: 'Kashi Heritage & Vedic Awakening',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/packages', '/packages/pkg-varanasi-heritage'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'packages.pkg-jaipur-royalty',
      name: 'Package: Jaipur Royal Palaces & Pink City Heritage',
      section: 'Packages',
      url: IMAGES.amberFort,
      defaultUrl: IMAGES.amberFort,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Amber Fort in Jaipur overlooking Maota Lake',
      title: 'Jaipur Royal Palaces & Pink City Heritage',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/packages', '/packages/pkg-jaipur-royalty'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'packages.pkg-varanasi-evening-aarti',
      name: 'Package: Varanasi Ghats & Evening Ganga Aarti',
      section: 'Packages',
      url: IMAGES.gangaAartiEvening,
      defaultUrl: IMAGES.gangaAartiEvening,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Evening Ganga Maha Aarti priests with multi-tiered brass lamps in Varanasi',
      title: 'Varanasi Ghats & Evening Ganga Aarti',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/packages', '/packages/pkg-varanasi-evening-aarti'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
    {
      id: 'packages.pkg-jaipur-pinkcity-custom',
      name: 'Package: Pink City Food & Custom Walk',
      section: 'Packages',
      url: IMAGES.johariBazaar,
      defaultUrl: IMAGES.johariBazaar,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Pink facades of Johari Bazaar in Jaipur walled city',
      title: 'Pink City Food & Custom Walk',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/packages', '/packages/pkg-jaipur-pinkcity-custom'],
      updatedBy: 'System Default',
      updatedAt: now,
    },
  ];

  // Auto-discover all Destinations (Varanasi & Jaipur)
  for (const dest of DESTINATIONS_DATA) {
    const isJaipur =
      dest.location.toLowerCase().includes('jaipur') ||
      dest.id.includes('jaipur') ||
      dest.id === 'hawa-mahal' ||
      dest.id === 'amber-fort' ||
      dest.id === 'albert-hall-museum' ||
      dest.id === 'jal-mahal' ||
      dest.id === 'patrika-gate' ||
      dest.id === 'johari-bazaar' ||
      dest.id === 'bapu-bazaar' ||
      dest.id === 'rajasthani-cuisine' ||
      dest.id === 'rajasthani-handicrafts';
    const section: ImageSection = isJaipur ? 'Jaipur Pages' : 'Varanasi Pages';
    entries.push({
      id: `destinations.${dest.id}`,
      name: `${dest.name} (${isJaipur ? 'Jaipur' : 'Varanasi'})`,
      section,
      url: dest.coverImage,
      defaultUrl: dest.coverImage,
      previousUrl: null,
      sourceType: 'default',
      altText: `${dest.name} — ${dest.tagline}`,
      title: dest.name,
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/', '/destinations', `/destinations/${dest.id}`, isJaipur ? '/destinations/jaipur' : '/destinations/varanasi'],
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Auto-discover all Travel Buddies
  for (const buddy of TRAVEL_BUDDIES_DATA) {
    entries.push({
      id: `buddies.${buddy.id}`,
      name: `${buddy.name} (${buddy.title})`,
      section: 'Buddy Section',
      url: buddy.avatar,
      defaultUrl: buddy.avatar,
      previousUrl: null,
      sourceType: 'default',
      altText: `${buddy.name} — Verified Travel Buddy`,
      title: buddy.name,
      objectPosition: 'center top',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/', '/buddies', `/buddies/${buddy.id}`, '/book'],
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Auto-discover all Travel Experiences
  for (const exp of EXPERIENCES_DATA) {
    entries.push({
      id: `experiences.${exp.id}`,
      name: exp.title,
      section: 'Travel Experiences',
      url: exp.coverImage,
      defaultUrl: exp.coverImage,
      previousUrl: null,
      sourceType: 'default',
      altText: exp.title,
      title: exp.title,
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/', '/experiences'],
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Auto-discover all Cultural Events & Festivals
  for (const evt of EVENTS_DATA) {
    entries.push({
      id: `events.${evt.id}`,
      name: `${evt.titleEn} (${evt.city})`,
      section: 'Events & Festivals',
      url: evt.coverImage,
      defaultUrl: evt.coverImage,
      previousUrl: null,
      sourceType: 'default',
      altText: `${evt.titleEn} — ${evt.city}`,
      title: evt.titleEn,
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/events', `/events/${evt.slug}`],
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Auto-discover all Travel Guides & Articles
  for (const guide of TRAVEL_GUIDES_DATA) {
    entries.push({
      id: `guides.${guide.slug}`,
      name: `Guide: ${guide.title}`,
      section: 'Blog / Articles',
      url: guide.coverImage,
      defaultUrl: guide.coverImage,
      previousUrl: null,
      sourceType: 'default',
      altText: guide.imageAlt || guide.title,
      title: guide.title,
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/travel-guides', `/travel-guides/${guide.slug}`],
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Testimonials showcase entry (if testimonial avatars/imagery are managed)
  if (TESTIMONIALS_DATA.length > 0) {
    entries.push({
      id: 'testimonials.featured',
      name: `Featured Traveler Story (${TESTIMONIALS_DATA[0].travelerName})`,
      section: 'Testimonials',
      url: IMAGES.heroBoatMorning,
      defaultUrl: IMAGES.heroBoatMorning,
      previousUrl: null,
      sourceType: 'default',
      altText: 'Morning boat ride featured in traveler testimonials',
      title: 'Traveler Testimonials Backdrop',
      objectPosition: 'center center',
      objectFit: 'cover',
      brightness: 1.0,
      overlayOpacity: 0,
      isHero: false,
      usagePaths: ['/', 'Testimonials'],
      updatedBy: 'System Default',
      updatedAt: now,
    });
  }

  // Also include a general Destination Pages showcase entry
  entries.push({
    id: 'destinations.banner',
    name: 'Destinations Directory Highlight',
    section: 'Destination Pages',
    url: IMAGES.kashiVishwanath,
    defaultUrl: IMAGES.kashiVishwanath,
    previousUrl: null,
    sourceType: 'default',
    altText: 'Kashi Vishwanath Dham Corridor',
    title: 'Destinations Highlight',
    objectPosition: 'center center',
    objectFit: 'cover',
    brightness: 1.0,
    overlayOpacity: 0,
    isHero: false,
    usagePaths: ['/destinations'],
    updatedBy: 'System Default',
    updatedAt: now,
  });

  const map: Record<string, ManagedImageEntry> = {};
  for (const item of entries) {
    map[item.id] = item;
  }
  return map;
}

/**
 * Validates external image URLs (strictly requires HTTPS, rejects unsafe schemes).
 */
export function validateExternalImageUrl(rawUrl: string): { valid: boolean; normalizedUrl?: string; error?: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Image URL cannot be empty.' };
  }
  if ((trimmed.startsWith('/images/') || trimmed.startsWith('images/')) && !trimmed.includes('..')) {
    return { valid: true, normalizedUrl: getAssetUrl(trimmed.replace(/^\/+/, '')) };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, error: 'External image URLs must use HTTPS for security.' };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, error: 'Please enter a valid HTTPS image URL.' };
  }
}

/**
 * Probes an image URL in the browser before saving so broken external URLs cannot silently replace working images.
 */
export function probeImageUrl(url: string, timeoutMs = 6000): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(true);
      return;
    }
    const img = new Image();
    const timer = setTimeout(() => {
      img.src = '';
      resolve(false);
    }, timeoutMs);

    img.onload = () => {
      clearTimeout(timer);
      resolve(img.naturalWidth > 0);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}

/**
 * Validates and optimizes an uploaded File using an offscreen canvas (resizes oversized images while preserving quality).
 */
export async function validateAndOptimizeImageFile(
  file: File,
  isHero: boolean,
  onProgress?: (pct: number) => void
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number }> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Unsupported file format. Please upload JPG, JPEG, PNG, WEBP, or AVIF.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File is too large. Maximum allowed size is 5 MB.');
  }

  onProgress?.(20);

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  onProgress?.(50);

  // Optimize dimensions & quality via offscreen canvas when browser canvas is available
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = isHero ? 2000 : 1400;
      let targetW = img.naturalWidth;
      let targetH = img.naturalHeight;

      if (targetW > maxDim || targetH > maxDim) {
        const ratio = Math.min(maxDim / targetW, maxDim / targetH);
        targetW = Math.round(targetW * ratio);
        targetH = Math.round(targetH * ratio);
      }

      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onProgress?.(100);
          resolve({ dataUrl: rawDataUrl, sizeBytes: file.size, width: img.naturalWidth, height: img.naturalHeight });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
        const optimizedDataUrl = canvas.toDataURL(outputMime, 0.86);
        onProgress?.(90);
        resolve({
          dataUrl: optimizedDataUrl,
          sizeBytes: Math.round((optimizedDataUrl.length * 3) / 4),
          width: targetW,
          height: targetH,
        });
      } catch {
        onProgress?.(100);
        resolve({ dataUrl: rawDataUrl, sizeBytes: file.size, width: img.naturalWidth, height: img.naturalHeight });
      }
    };
    img.onerror = () => {
      onProgress?.(100);
      resolve({ dataUrl: rawDataUrl, sizeBytes: file.size, width: 0, height: 0 });
    };
    img.src = rawDataUrl;
  });
}

/**
 * Loads managed images by merging defaults with local cache, Express API, and Supabase DB.
 */
export async function loadManagedImages(): Promise<Record<string, ManagedImageEntry>> {
  const catalog = buildDefaultImageCatalog();

  // 1. Merge local cache immediately (preserving custom overrides while never letting stale defaults win)
  try {
    const raw = localStorage.getItem(STORAGE_IMAGES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, Partial<ManagedImageEntry>>;
      for (const [id, patch] of Object.entries(parsed)) {
        if (catalog[id]) {
          catalog[id] = mergeManagedImagePatch(catalog[id], patch);
        }
      }
    }
  } catch {
    // ignore corrupt local cache
  }

  // 2. Merge Supabase website_images if configured
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase.from('website_images').select('*');
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (catalog[row.id]) {
            catalog[row.id] = mergeManagedImagePatch(catalog[row.id], row);
          }
        }
        persistManagedImagesLocally(catalog);
      }
    } catch {
      // fallback to local cache
    }
  }

  // 3. Merge Express API /api/images if reachable
  try {
    const res = await fetch(`${API_BASE}/api/images`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.images)) {
        for (const row of json.images) {
          if (catalog[row.id]) {
            catalog[row.id] = mergeManagedImagePatch(catalog[row.id], row, (rawUrl) =>
              rawUrl.startsWith('/uploads/') ? `${API_BASE}${rawUrl}` : rawUrl
            );
          }
        }
        persistManagedImagesLocally(catalog);
      }
    }
  } catch {
    // Express API optional when running static SPA
  }

  return catalog;
}

export function persistManagedImagesLocally(images: Record<string, ManagedImageEntry>): void {
  try {
    localStorage.setItem(STORAGE_IMAGES_KEY, JSON.stringify(images));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('tob_image_sync');
      ch.postMessage({ type: 'IMAGES_UPDATED', timestamp: Date.now() });
      ch.close();
    }
  } catch (err) {
    console.warn('Unable to cache managed images locally (quota exceeded?):', err);
  }
}

export function getImageAuditLogs(): ImageAuditEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function appendImageAuditLog(entry: Omit<ImageAuditEntry, 'id' | 'createdAt'>): ImageAuditEntry {
  const full: ImageAuditEntry = {
    ...entry,
    id: `img_aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  try {
    const prev = getImageAuditLogs();
    const next = [full, ...prev].slice(0, 200);
    localStorage.setItem(STORAGE_AUDIT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return full;
}

/**
 * Persists an updated image entry to Supabase (DB + Storage if dataUrl) and Express backend if connected.
 */
export async function persistManagedImageUpdate(
  entry: ManagedImageEntry,
  actionType: ImageAuditEntry['actionType'],
  adminEmail: string,
  uploadDataUrl?: string
): Promise<ManagedImageEntry> {
  let finalEntry = { ...entry, updatedBy: adminEmail, updatedAt: new Date().toISOString() };

  // 1. Supabase Storage + DB sync if configured
  if (isSupabaseConfigured()) {
    try {
      if (uploadDataUrl && uploadDataUrl.startsWith('data:image/')) {
        const res = await fetch(uploadDataUrl);
        const blob = await res.blob();
        const ext = blob.type.split('/')[1] || 'webp';
        const storagePath = `${entry.id.replace(/\./g, '_')}_${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('website-images')
          .upload(storagePath, blob, { cacheControl: '3600', upsert: false, contentType: blob.type });

        if (!uploadErr) {
          const { data: pub } = supabase.storage.from('website-images').getPublicUrl(storagePath);
          if (pub?.publicUrl) {
            finalEntry.url = pub.publicUrl;
          }
        }
      }

      await supabase.from('website_images').upsert([
        {
          id: finalEntry.id,
          name: finalEntry.name,
          section: finalEntry.section,
          url: finalEntry.url,
          previous_url: finalEntry.previousUrl,
          source_type: finalEntry.sourceType,
          alt_text: finalEntry.altText,
          title: finalEntry.title,
          object_position: finalEntry.objectPosition,
          object_fit: finalEntry.objectFit,
          brightness: finalEntry.brightness,
          overlay_opacity: finalEntry.overlayOpacity,
          is_hero: finalEntry.isHero,
          usage_paths: finalEntry.usagePaths,
          updated_by: adminEmail,
          updated_at: finalEntry.updatedAt,
        },
      ]);

      await supabase.from('image_audit_logs').insert([
        {
          id: `aud_${Date.now()}`,
          admin_id: adminEmail,
          image_id: finalEntry.id,
          previous_url: finalEntry.previousUrl,
          new_url: finalEntry.url,
          action_type: actionType,
        },
      ]);
    } catch (err) {
      console.warn('Supabase image sync warning:', err);
    }
  }

  // 2. Express Backend sync if token & server available
  const token = localStorage.getItem('tob_api_token');
  if (token) {
    try {
      if (uploadDataUrl && uploadDataUrl.startsWith('data:image/')) {
        const res = await fetch(`${API_BASE}/api/images/admin/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            imageId: finalEntry.id,
            name: finalEntry.name,
            section: finalEntry.section,
            dataUrl: uploadDataUrl,
            altText: finalEntry.altText,
            title: finalEntry.title,
            objectPosition: finalEntry.objectPosition,
            objectFit: finalEntry.objectFit,
            brightness: finalEntry.brightness,
            overlayOpacity: finalEntry.overlayOpacity,
            isHero: finalEntry.isHero,
            usagePaths: finalEntry.usagePaths,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.image?.url) {
            finalEntry.url = json.image.url.startsWith('/uploads/')
              ? `${API_BASE}${json.image.url}`
              : json.image.url;
          }
        }
      } else {
        await fetch(`${API_BASE}/api/images/admin/${encodeURIComponent(finalEntry.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: finalEntry.name,
            section: finalEntry.section,
            url: finalEntry.url,
            sourceType: finalEntry.sourceType,
            altText: finalEntry.altText,
            title: finalEntry.title,
            objectPosition: finalEntry.objectPosition,
            objectFit: finalEntry.objectFit,
            brightness: finalEntry.brightness,
            overlayOpacity: finalEntry.overlayOpacity,
            isHero: finalEntry.isHero,
            usagePaths: finalEntry.usagePaths,
          }),
        });
      }
    } catch {
      // Backend optional in static mode
    }
  }

  appendImageAuditLog({
    adminId: adminEmail,
    imageId: finalEntry.id,
    previousUrl: finalEntry.previousUrl,
    newUrl: finalEntry.url,
    actionType,
  });

  return finalEntry;
}

/**
 * Resets a managed image back to its own verified default in Supabase and Express API.
 */
export async function persistManagedImageReset(
  defaultEntry: ManagedImageEntry,
  previousUrl: string | null,
  adminEmail: string
): Promise<ManagedImageEntry> {
  const now = new Date().toISOString();
  const resetEntry: ManagedImageEntry = {
    ...defaultEntry,
    url: defaultEntry.defaultUrl,
    previousUrl,
    sourceType: 'default',
    updatedBy: adminEmail,
    updatedAt: now,
  };

  if (isSupabaseConfigured()) {
    try {
      await supabase.from('website_images').delete().eq('id', defaultEntry.id);
      await supabase.from('image_audit_logs').insert([
        {
          id: `aud_${Date.now()}`,
          admin_id: adminEmail,
          image_id: defaultEntry.id,
          previous_url: previousUrl,
          new_url: defaultEntry.defaultUrl,
          action_type: 'DELETE',
        },
      ]);
    } catch (err) {
      console.warn('Supabase image reset warning:', err);
    }
  }

  const token = localStorage.getItem('tob_api_token');
  if (token) {
    try {
      await fetch(`${API_BASE}/api/images/admin/${encodeURIComponent(defaultEntry.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Backend optional in static mode
    }
  }

  appendImageAuditLog({
    adminId: adminEmail,
    imageId: defaultEntry.id,
    previousUrl,
    newUrl: defaultEntry.defaultUrl,
    actionType: 'DELETE',
  });

  return resetEntry;
}
