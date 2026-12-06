import { IMAGES } from '../assets/images';
import { DESTINATIONS_DATA, TRAVEL_BUDDIES_DATA, EXPERIENCES_DATA, TESTIMONIALS_DATA } from '../data/mockData';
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
      url: getAssetUrl('images/places/dashashwamedh-ghat-varanasi.jpg'),
      defaultUrl: getAssetUrl('images/places/dashashwamedh-ghat-varanasi.jpg'),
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
      name: 'Varanasi Sunrise Vista',
      section: 'Home Page',
      url: IMAGES.heroGhatSunrise,
      defaultUrl: IMAGES.heroGhatSunrise,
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
  ];

  // Auto-discover all Destinations (Varanasi & Jaipur)
  for (const dest of DESTINATIONS_DATA) {
    const isJaipur = dest.location.toLowerCase().includes('jaipur') || dest.id.includes('jaipur') || dest.id === 'hawa-mahal' || dest.id === 'amber-fort' || dest.id === 'albert-hall-museum';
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
      usagePaths: ['/', '/destinations', `/destinations/${dest.id}`],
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

  // 1. Merge local cache immediately
  try {
    const raw = localStorage.getItem(STORAGE_IMAGES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, Partial<ManagedImageEntry>>;
      for (const [id, patch] of Object.entries(parsed)) {
        if (catalog[id]) {
          catalog[id] = { ...catalog[id], ...patch };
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
            catalog[row.id] = {
              ...catalog[row.id],
              url: row.url || catalog[row.id].url,
              previousUrl: row.previous_url || null,
              sourceType: row.source_type || catalog[row.id].sourceType,
              altText: row.alt_text ?? catalog[row.id].altText,
              title: row.title ?? catalog[row.id].title,
              objectPosition: row.object_position || catalog[row.id].objectPosition,
              objectFit: row.object_fit === 'contain' ? 'contain' : 'cover',
              brightness: Number(row.brightness ?? catalog[row.id].brightness),
              overlayOpacity: Number(row.overlay_opacity ?? catalog[row.id].overlayOpacity),
              updatedBy: row.updated_by || catalog[row.id].updatedBy,
              updatedAt: row.updated_at || catalog[row.id].updatedAt,
            };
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
            const resolvedUrl = row.url.startsWith('/uploads/') ? `${API_BASE}${row.url}` : row.url;
            catalog[row.id] = {
              ...catalog[row.id],
              url: resolvedUrl,
              previousUrl: row.previous_url || null,
              sourceType: row.source_type || catalog[row.id].sourceType,
              altText: row.alt_text ?? catalog[row.id].altText,
              title: row.title ?? catalog[row.id].title,
              objectPosition: row.object_position || catalog[row.id].objectPosition,
              objectFit: row.object_fit === 'contain' ? 'contain' : 'cover',
              brightness: Number(row.brightness ?? catalog[row.id].brightness),
              overlayOpacity: Number(row.overlay_opacity ?? catalog[row.id].overlayOpacity),
              updatedBy: row.updated_by || catalog[row.id].updatedBy,
              updatedAt: row.updated_at || catalog[row.id].updatedAt,
            };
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
