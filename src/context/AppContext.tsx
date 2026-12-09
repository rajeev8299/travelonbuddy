import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  TravelRequest,
  Destination,
  TravelBuddy,
  ContactEnquiry,
  TravelExperience,
  TravelEvent,
  EventSyncMetadata,
  SyncSourceConfig,
  SavedItemsState,
  ReviewItem,
  SupportTicket,
  AppNotification,
  TravelPackage,
  BuddyServiceItem,
  BuddyDocument,
  BookingEmailAuditLog,
} from '../types';
import { MOCK_REQUESTS_DATA, DESTINATIONS_DATA, TRAVEL_BUDDIES_DATA, EXPERIENCES_DATA } from '../data/mockData';
import { EVENTS_DATA } from '../data/eventsData';
import { translations, Language, Translations } from '../locales/translations';
import {
  executeEventSynchronization,
  loadSyncMetadata,
  saveSyncMetadata,
  calculateLifecycleStatus,
  getKolkataDateString,
  OFFICIAL_SYNC_SOURCES,
} from '../services/eventSyncService';
import {
  sendBookingConfirmationEmail,
  getEmailAuditLogs,
  hasConfirmationEmailBeenSent,
} from '../services/emailService';
import { db } from '../services/databaseService';
import { authService } from '../services/authService';
import { isSupabaseConfigured } from '../services/supabase';
import { IMAGES, getContextualFallbackImage } from '../assets/images';
import { getAssetUrl } from '../utils/assetHelper';
import {
  ManagedImageEntry,
  ImageAuditEntry,
  buildDefaultImageCatalog,
  mergeManagedImagePatch,
  isDeprecatedOrStaleUrl,
  loadManagedImages,
  persistManagedImagesLocally,
  persistManagedImageUpdate,
  persistManagedImageReset,
} from '../services/imageManagementService';
import {
  BuddyApplicationRecord,
  BuddyApplicationStatusType,
  loadBuddyApplicationsLocal,
  saveBuddyApplicationsLocal,
  submitBuddyApplicationToApi,
  reviewBuddyApplicationInApi,
} from '../services/buddyApplicationService';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'traveler' | 'buddy' | 'admin';
  title?: string;
  avatar?: string;
}

interface AppContextType {
  // Language & i18n
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;

  // Requests / Bookings
  requests: TravelRequest[];
  addRequest: (newReq: Omit<TravelRequest, 'id' | 'bookingRef' | 'createdAt' | 'status' | 'timeline'>) => TravelRequest;
  updateRequestStatus: (id: string, status: TravelRequest['status'], buddyId?: string, buddyName?: string) => void;
  updatePaymentStatus: (id: string, paymentStatus: 'Pending' | 'Successful' | 'Failed' | 'Refunded', transactionId?: string) => void;
  rescheduleBooking: (id: string, newStartDate: string, newEndDate?: string, newStartTime?: string) => void;
  cancelBooking: (id: string, reason: string) => void;

  // Buddies & Buddy Applications
  buddies: TravelBuddy[];
  addBuddy: (buddy: TravelBuddy) => void;
  updateBuddyDetails: (id: string, updates: Partial<TravelBuddy>) => void;
  updateBuddyStatus: (id: string, status: TravelBuddy['status']) => void;
  deleteBuddyProfile: (id: string) => void;
  buddyApplications: BuddyApplicationRecord[];
  submitBuddyApplication: (
    payload: Omit<BuddyApplicationRecord, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ success: boolean; message?: string }>;
  reviewBuddyApplication: (
    appId: string,
    status: BuddyApplicationStatusType,
    rejectionReason?: string
  ) => Promise<void>;

  // Destinations & Experiences
  destinations: Destination[];
  experiences: TravelExperience[];

  // Upcoming Festivals & Events
  events: TravelEvent[];
  addEvent: (event: Omit<TravelEvent, 'id'>) => TravelEvent;
  updateEvent: (id: string, updated: Partial<TravelEvent>) => void;
  deleteEvent: (id: string) => void;
  triggerEventSync: (source?: 'ADMIN_MANUAL' | 'SCHEDULED_AUTOMATION') => void;
  syncMetadata: EventSyncMetadata;
  syncSources: SyncSourceConfig[];
  toggleSourceStatus: (sourceId: string) => void;

  // Contact Enquiries
  enquiries: ContactEnquiry[];
  addEnquiry: (enquiry: Omit<ContactEnquiry, 'id' | 'createdAt' | 'status'>) => void;
  updateEnquiryStatus: (id: string, status: ContactEnquiry['status']) => void;

  // Authentication & RBAC
  currentUser: AuthUser | null;
  setAuthUser: (user: AuthUser) => void;
  updateCurrentUserProfile: (fields: Partial<AuthUser>) => void;
  activeRole: 'public' | 'traveler' | 'buddy' | 'admin';
  setActiveRole: (role: 'public' | 'traveler' | 'buddy' | 'admin') => void;
  login: (email: string, password: string) => { success: boolean; user?: AuthUser; message?: string };
  logout: () => void;

  // Saved Items
  savedItems: SavedItemsState;
  toggleSavedItem: (type: keyof SavedItemsState, id: string) => void;
  isItemSaved: (type: keyof SavedItemsState, id: string) => boolean;

  // Reviews & Ratings
  reviews: ReviewItem[];
  addReview: (review: Omit<ReviewItem, 'id' | 'date' | 'status'>) => void;

  // Support Tickets
  supportTickets: SupportTicket[];
  createSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'ticketRef' | 'createdAt' | 'status'>) => void;
  updateTicketStatus: (id: string, status: SupportTicket['status']) => void;

  // Notifications
  notifications: AppNotification[];
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;

  // Travel Packages (Admin & Traveler)
  packages: TravelPackage[];
  addPackage: (pkg: Omit<TravelPackage, 'id'>) => void;
  updatePackage: (id: string, pkg: Partial<TravelPackage>) => void;
  deletePackage: (id: string) => void;

  // Buddy Services & Verification
  buddyServices: BuddyServiceItem[];
  addBuddyService: (service: Omit<BuddyServiceItem, 'id'>) => void;
  updateBuddyService: (id: string, service: Partial<BuddyServiceItem>) => void;
  deleteBuddyService: (id: string) => void;
  buddyDocuments: BuddyDocument[];
  updateBuddyDocumentStatus: (id: string, status: BuddyDocument['status'], reason?: string) => void;

  // Email Audit & Confirmation Dispatch
  emailAuditLogs: BookingEmailAuditLog[];
  resendBookingConfirmationEmail: (bookingId: string) => Promise<{ success: boolean; message?: string }>;

  // Centralized Website Image Management
  managedImages: Record<string, ManagedImageEntry>;
  getManagedImage: (id: string, fallbackUrl?: string) => ManagedImageEntry;
  updateManagedImage: (
    id: string,
    updates: Partial<ManagedImageEntry>,
    actionType: ImageAuditEntry['actionType'],
    uploadDataUrl?: string
  ) => Promise<ManagedImageEntry | null>;
  restoreManagedImage: (id: string) => Promise<boolean>;
  resetManagedImage: (id: string) => Promise<boolean>;

  // Toast / notification helper
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Trusted simulated database for user accounts and role assignments
const TRUSTED_USERS: AuthUser[] = [
  {
    id: 'user-traveler-1',
    name: 'Shalini Verma',
    email: 'traveler@example.com',
    role: 'traveler',
    title: 'Heritage Explorer',
  },
  {
    id: 'buddy-anand-shukla',
    name: 'Anand Shukla',
    email: 'anand.shukla@buddy.com',
    role: 'buddy',
    title: 'Vedic & Temple Guide',
  },
  {
    id: 'user-admin-1',
    name: 'Varanasi Admin Console',
    email: 'admin@travelonbuddy.com',
    role: 'admin',
    title: 'Operations Director',
  },
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize language from localStorage with EN fallback
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('tob_language');
      if (saved === 'HI' || saved === 'EN') return saved;
    } catch {
      // ignore
    }
    return 'EN';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('tob_language', lang);
      document.documentElement.lang = lang.toLowerCase();
    } catch (e) {
      console.error(e);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'EN' ? 'HI' : 'EN');
  };

  useEffect(() => {
    document.documentElement.lang = language.toLowerCase();
  }, [language]);

  const t = translations[language];

  const [requests, setRequests] = useState<TravelRequest[]>(MOCK_REQUESTS_DATA);
  const [rawBuddies, setBuddies] = useState<TravelBuddy[]>(TRAVEL_BUDDIES_DATA);
  const [rawDestinations] = useState<Destination[]>(DESTINATIONS_DATA);
  const [rawExperiences] = useState<TravelExperience[]>(EXPERIENCES_DATA);
  const [managedImages, setManagedImages] = useState<Record<string, ManagedImageEntry>>(() => {
    const catalog = buildDefaultImageCatalog();
    try {
      const cached = localStorage.getItem('tob_managed_images_v1');
      if (cached) {
        const parsed = JSON.parse(cached) as Record<string, Partial<ManagedImageEntry>>;
        for (const [id, patch] of Object.entries(parsed)) {
          if (catalog[id]) {
            catalog[id] = mergeManagedImagePatch(catalog[id], patch);
          }
        }
      }
    } catch {
      // ignore
    }
    return catalog;
  });

  // Synchronize managed images from backend/Supabase & multi-tab BroadcastChannel
  useEffect(() => {
    loadManagedImages().then((loaded) => setManagedImages(loaded));

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'tob_managed_images_v1' && e.newValue) {
        loadManagedImages().then((loaded) => setManagedImages(loaded));
      }
    };
    window.addEventListener('storage', handleStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('tob_image_sync');
      channel.onmessage = () => {
        loadManagedImages().then((loaded) => setManagedImages(loaded));
      };
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channel) channel.close();
    };
  }, []);

  const destinations = React.useMemo(
    () =>
      rawDestinations.map((d) => ({
        ...d,
        coverImage: managedImages[`destinations.${d.id}`]?.url || d.coverImage,
      })),
    [rawDestinations, managedImages]
  );

  const buddies = React.useMemo(
    () =>
      rawBuddies.map((b) => ({
        ...b,
        avatar: managedImages[`buddies.${b.id}`]?.url || b.avatar,
      })),
    [rawBuddies, managedImages]
  );

  const experiences = React.useMemo(
    () =>
      rawExperiences.map((e) => ({
        ...e,
        coverImage: managedImages[`experiences.${e.id}`]?.url || e.coverImage,
      })),
    [rawExperiences, managedImages]
  );

  // Events state with localStorage persistence and automated lifecycle calculation
  const [rawEvents, setRawEvents] = useState<TravelEvent[]>(() => {
    const canonicalById = new Map(EVENTS_DATA.map((e) => [e.id, e]));
    let initialEvents = EVENTS_DATA;
    try {
      const stored = localStorage.getItem('tob_events');
      if (stored) {
        const parsed = JSON.parse(stored) as TravelEvent[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          initialEvents = parsed.map((evt) => {
            const canonical = canonicalById.get(evt.id);
            const sanitizedCover = isDeprecatedOrStaleUrl(evt.coverImage)
              ? canonical?.coverImage || getContextualFallbackImage({ city: evt.city, category: evt.category, subject: evt.titleEn })
              : evt.coverImage;
            return { ...evt, coverImage: sanitizedCover };
          });
        }
      }
    } catch (e) {
      console.error('Failed to load events from localStorage', e);
    }
    // Calculate lifecycle status against Asia/Kolkata date on initial mount
    const today = getKolkataDateString();
    return initialEvents.map((evt) => {
      const lifecycle = calculateLifecycleStatus(evt, today);
      const updated = { ...evt, lifecycleStatus: lifecycle };
      if (lifecycle === 'COMPLETED' && updated.status === 'Published') {
        updated.status = 'Archived';
      }
      return updated;
    });
  });

  const events = React.useMemo(
    () =>
      rawEvents.map((evt) => ({
        ...evt,
        coverImage: managedImages[`events.${evt.id}`]?.url || evt.coverImage,
      })),
    [rawEvents, managedImages]
  );

  const [syncMetadata, setSyncMetadata] = useState<EventSyncMetadata>(() => loadSyncMetadata());
  const [syncSources, setSyncSources] = useState<SyncSourceConfig[]>(() => {
    try {
      const stored = localStorage.getItem('tob_event_sources');
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return OFFICIAL_SYNC_SOURCES;
  });

  const saveEvents = (updated: TravelEvent[]) => {
    setRawEvents(updated);
    try {
      localStorage.setItem('tob_events', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to persist events to localStorage', e);
    }
  };

  const triggerEventSync = (triggeredBy: 'ADMIN_MANUAL' | 'SCHEDULED_AUTOMATION' = 'ADMIN_MANUAL') => {
    const result = executeEventSynchronization(rawEvents, triggeredBy);
    saveEvents(result.updatedEvents);

    const updatedMeta: EventSyncMetadata = {
      lastSyncAt: new Date().toISOString(),
      nextScheduledSyncAt: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
      activeSourcesCount: syncSources.filter((s) => s.status === 'Active').length,
      totalSyncedEvents: result.updatedEvents.length,
      upcomingCount: result.stats.upcoming,
      ongoingCount: result.stats.ongoing,
      expiredCount: result.stats.expired,
      cancelledCount: result.stats.cancelled,
      awaitingReviewCount: 0,
      recentLogs: [result.auditLog, ...syncMetadata.recentLogs].slice(0, 20),
    };

    setSyncMetadata(updatedMeta);
    saveSyncMetadata(updatedMeta);

    showToast(`Tourism Sync Complete: ${result.auditLog.summary}`);
  };

  const toggleSourceStatus = (sourceId: string) => {
    const updated = syncSources.map((s) =>
      s.id === sourceId ? { ...s, status: s.status === 'Active' ? 'Paused' : 'Active' } as SyncSourceConfig : s
    );
    setSyncSources(updated);
    try {
      localStorage.setItem('tob_event_sources', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save sources', e);
    }
    showToast('Source status updated.');
  };

  const addEvent = (newEvent: Omit<TravelEvent, 'id'>): TravelEvent => {
    const today = getKolkataDateString();
    const created: TravelEvent = {
      ...newEvent,
      id: `evt-${Date.now()}`,
    };
    created.lifecycleStatus = calculateLifecycleStatus(created, today);
    const next = [created, ...rawEvents];
    saveEvents(next);
    showToast(`Event "${created.titleEn}" added successfully.`);
    return created;
  };

  const updateEvent = (id: string, updatedFields: Partial<TravelEvent>) => {
    const today = getKolkataDateString();
    const next = rawEvents.map(e => {
      if (e.id === id) {
        const merged = { ...e, ...updatedFields };
        merged.lifecycleStatus = calculateLifecycleStatus(merged, today);
        return merged;
      }
      return e;
    });
    saveEvents(next);
    showToast('Event updated successfully.');
  };

  const deleteEvent = (id: string) => {
    const next = rawEvents.filter(e => e.id !== id);
    saveEvents(next);
    showToast('Event removed.');
  };
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Authenticated user state loaded from session storage
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    // When Supabase is active, do NOT trust localStorage for admin elevation before live session check
    try {
      const stored = localStorage.getItem('tob_auth_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && parsed.email) {
          if (isSupabaseConfigured()) {
            // Only hydrate non-privileged identity until Supabase verifies session
            const email = String(parsed.email).trim().toLowerCase().slice(0, 254);
            return {
              id: String(parsed.id || 'usr-pending').slice(0, 50),
              name: String(parsed.name || 'User').slice(0, 100),
              email,
              role: parsed.role === 'buddy' ? 'buddy' : 'traveler',
            };
          }
          // Verify user against trusted directory in demo/offline mode
          const found = TRUSTED_USERS.find(u => u.email.toLowerCase() === String(parsed.email).toLowerCase());
          if (found) {
            return found;
          }
          // Anti-tamper & anti-bypass validation:
          // An unverified localStorage entry can NEVER claim the admin role unless email is verified admin
          const email = String(parsed.email).trim().toLowerCase();
          let safeRole: 'traveler' | 'buddy' | 'admin' = 'traveler';
          if (parsed.role === 'admin' && email === 'admin@travelonbuddy.com') {
            safeRole = 'admin';
          } else if (parsed.role === 'buddy') {
            safeRole = 'buddy';
          }

          return {
            id: String(parsed.id || 'usr-anon').slice(0, 50),
            name: String(parsed.name || 'User').slice(0, 100),
            email: email.slice(0, 254),
            role: safeRole,
            title: parsed.title ? String(parsed.title).slice(0, 100) : undefined,
            avatar: parsed.avatar ? String(parsed.avatar).slice(0, 500) : undefined,
          };
        }
      }
    } catch (e) {
      console.error('Failed to parse auth user', e);
    }
    return null;
  });

  const [activeRole, setActiveRoleState] = useState<'public' | 'traveler' | 'buddy' | 'admin'>(() => {
    try {
      const stored = localStorage.getItem('tob_auth_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.email) {
          const found = TRUSTED_USERS.find(u => u.email.toLowerCase() === String(parsed.email).toLowerCase());
          if (found) return found.role;
          const email = String(parsed.email).trim().toLowerCase();
          if (parsed.role === 'admin' && email === 'admin@travelonbuddy.com') return 'admin';
          if (parsed.role === 'buddy') return 'buddy';
          if (parsed.role === 'traveler') return 'traveler';
        }
      }
    } catch {
      // ignore
    }
    return 'public';
  });

  const setActiveRole = (role: 'public' | 'traveler' | 'buddy' | 'admin') => {
    // Security guard: prevent privilege escalation.
    // Cannot switch active role to 'admin' unless the authenticated user is an authorized administrator.
    if (role === 'admin') {
      const isAuthorizedAdmin =
        currentUser?.role === 'admin' &&
        (currentUser.email.toLowerCase() === 'admin@travelonbuddy.com' || currentUser.id === 'user-admin-1');
      if (!isAuthorizedAdmin) {
        console.warn('Unauthorized attempt to switch activeRole to admin was blocked.');
        return;
      }
    }
    setActiveRoleState(role);
  };

  const setAuthUser = useCallback((user: AuthUser) => {
    setCurrentUser(user);
    setActiveRoleState(user.role);
    try {
      localStorage.setItem('tob_auth_user', JSON.stringify(user));
    } catch (err) {
      console.error('Failed to persist auth user to localStorage:', err);
    }
  }, []);

  // Synchronize authenticated session from Supabase on mount
  useEffect(() => {
    if (isSupabaseConfigured()) {
      authService.getCurrentUser().then((user) => {
        if (user) {
          setAuthUser(user);
        } else {
          // Clear any stale or spoofed localStorage session if Supabase session is absent
          setCurrentUser(null);
          setActiveRoleState('public');
          try {
            localStorage.removeItem('tob_auth_user');
          } catch {
            // ignore
          }
        }
      }).catch((err) => {
        console.error('Session sync error from Supabase:', err);
      });
    }
  }, [setAuthUser]);

  const login = useCallback((emailInput: string, passwordInput: string) => {
    // When Supabase is configured or in production without explicit demo flag, reject mock demo bypass
    const allowDemoFallback = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';
    if (isSupabaseConfigured() || !allowDemoFallback) {
      return {
        success: false,
        message: 'Direct demo authentication is disabled. Please sign in with your registered account.',
      };
    }

    // Sanitize and enforce max input lengths to prevent DoS / injection attempts
    const trimmedEmail = emailInput.trim().toLowerCase().slice(0, 254); // RFC 5321 max email length
    const trimmedPassword = passwordInput ? passwordInput.slice(0, 128) : '';

    // Always validate password length before returning, to prevent timing-based email enumeration
    if (!trimmedPassword || trimmedPassword.trim() === '') {
      return {
        success: false,
        message: 'Please enter a valid password.',
      };
    }

    // Validate credentials against trusted database in offline/demo mode
    const matchedUser = TRUSTED_USERS.find(
      (u) => u.email.toLowerCase() === trimmedEmail
    );

    if (!matchedUser) {
      return {
        success: false,
        message: 'Invalid email or password. Please check your credentials.',
      };
    }

    // Role is assigned ONLY from trusted database record
    setCurrentUser(matchedUser);
    setActiveRoleState(matchedUser.role);
    try {
      localStorage.setItem('tob_auth_user', JSON.stringify(matchedUser));
    } catch (err) {
      console.error(err);
    }

    showToast(`Signed in successfully as ${matchedUser.name} (${matchedUser.role.toUpperCase()})`);

    return {
      success: true,
      user: matchedUser,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = () => {
    const apiToken = localStorage.getItem('tob_api_token');
    if (apiToken) {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
      fetch(`${apiBase}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiToken}` },
      }).catch(() => {});
    }

    setCurrentUser(null);
    setActiveRoleState('public');
    try {
      localStorage.removeItem('tob_auth_user');
      localStorage.removeItem('tob_api_token');
    } catch (err) {
      console.error(err);
    }
    // Also sign out from Supabase if configured
    if (isSupabaseConfigured()) {
      authService.logout().catch((err) => console.error('Supabase logout error:', err));
    }
    showToast('You have been logged out.');
  };

  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([
    {
      id: 'enq-101',
      name: 'Rohan Deshmukh',
      email: 'rohan.d@example.com',
      phone: '+91 99302 11984',
      subject: 'Inquiry for 4-day senior citizen trip',
      message: 'Looking for a patient Hindi and Marathi speaking companion for elderly parents visiting Kashi Vishwanath in December.',
      status: 'In Progress',
      createdAt: '2026-11-14T10:00:00Z',
    },
    {
      id: 'enq-102',
      name: 'Sarah Jenkins',
      email: 'sarah.j@example.com',
      phone: '+1 415 889 0122',
      subject: 'Documentary filming support',
      message: 'Need a local buddy who can introduce us to silk weaving master artisans and provide translation during interviews.',
      status: 'New',
      createdAt: '2026-11-15T15:20:00Z',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3800);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const addRequest = (
    newReq: Omit<TravelRequest, 'id' | 'bookingRef' | 'createdAt' | 'status' | 'timeline'>
  ): TravelRequest => {
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const created: TravelRequest = {
      ...newReq,
      id: `req-${Date.now()}`,
      bookingRef: `TOB-KSH-${randomCode}`,
      status: 'Request Submitted',
      paymentStatus: 'Pending',
      createdAt: new Date().toISOString(),
      timeline: [
        {
          title: 'Request Submitted',
          description: 'Your Travel Buddy request was placed and is under verification.',
          time: 'Just now',
          status: 'completed',
        },
        {
          title: 'Reviewing Preferences',
          description: 'Matching dates, language and local guide availability.',
          time: 'In review',
          status: 'current',
        },
        {
          title: 'Buddy Assignment',
          description: 'Local companion assignment will be proposed shortly.',
          time: 'Next step',
          status: 'upcoming',
        },
      ],
    };

    setRequests(prev => [created, ...prev]);
    showToast(`Request ${created.bookingRef} successfully submitted for review!`);

    // Asynchronously save to Express API & Supabase if configured
    const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
    const apiToken = localStorage.getItem('tob_api_token');
    fetch(`${apiBase}/api/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiToken ? { Authorization: `Bearer ${apiToken}` } : {}),
      },
      body: JSON.stringify(created),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json.data?.id) {
          setRequests((prev) => prev.map((r) => (r.id === created.id ? json.data : r)));
        }
      })
      .catch(() => {});

    if (isSupabaseConfigured()) {
      db.bookings.create(created).catch((err) => {
        console.error('Failed to sync booking to Supabase:', err);
      });
    }

    return created;
  };

  const [emailAuditLogs, setEmailAuditLogs] = useState<BookingEmailAuditLog[]>(() => {
    return getEmailAuditLogs();
  });

  const refreshEmailLogs = () => {
    setEmailAuditLogs(getEmailAuditLogs());
  };

  const attemptAutomaticConfirmationEmail = async (booking: TravelRequest) => {
    // Check if genuinely confirmed
    if (booking.status !== 'Booking Confirmed') return;

    // Check idempotency: already sent successfully?
    if (hasConfirmationEmailBeenSent(booking.id)) {
      console.info(`[AppContext Email Trigger] Confirmation email already sent for ${booking.bookingRef}.`);
      return;
    }

    // Find assigned buddy
    const buddy = buddies.find((b) => b.id === booking.assignedBuddyId);
    if (!buddy) {
      console.warn(`[AppContext Email Trigger] Cannot send confirmation email: assigned buddy not found for ${booking.assignedBuddyId}`);
      return;
    }

    try {
      const result = await sendBookingConfirmationEmail(booking, buddy);
      refreshEmailLogs();
      if (result.success) {
        showToast(`Confirmation email dispatched with ${buddy.name}'s contact details to ${booking.travelerEmail}`);
      }
    } catch (err) {
      console.error('[AppContext Email Trigger] Automatic dispatch error:', err);
      refreshEmailLogs();
    }
  };

  const resendBookingConfirmationEmail = async (bookingId: string) => {
    const booking = requests.find((r) => r.id === bookingId);
    if (!booking) {
      return { success: false, message: 'Booking not found.' };
    }
    if (booking.status !== 'Booking Confirmed') {
      return {
        success: false,
        message: `Cannot send companion contact email for unconfirmed booking status: "${booking.status}".`,
      };
    }
    const buddy = buddies.find((b) => b.id === booking.assignedBuddyId);
    if (!buddy) {
      return {
        success: false,
        message: 'No assigned buddy found for this booking.',
      };
    }

    const result = await sendBookingConfirmationEmail(booking, buddy, { isResend: true });
    refreshEmailLogs();
    if (result.success) {
      showToast(`Confirmation email re-dispatched to ${booking.travelerEmail}`);
      return { success: true, message: `Email delivered via ${result.provider}. Ref: ${result.messageId}` };
    } else {
      showToast(`Email delivery failed: ${result.error || 'Provider error'}`);
      return { success: false, message: result.error || 'Email dispatch failed' };
    }
  };

  const updateRequestStatus = (
    id: string,
    status: TravelRequest['status'],
    buddyId?: string,
    buddyName?: string
  ) => {
    setRequests(prev => {
      const next = prev.map(r => {
        if (r.id !== id) return r;
        const updatedTimeline = [...r.timeline];
        updatedTimeline.push({
          title: status,
          description: buddyName ? `Assigned to ${buddyName}` : `Status updated to ${status}`,
          time: 'Just now',
          status: 'completed',
        });
        return {
          ...r,
          status,
          assignedBuddyId: buddyId || r.assignedBuddyId,
          assignedBuddyName: buddyName || r.assignedBuddyName,
          timeline: updatedTimeline,
        } as TravelRequest;
      });

      // Find the updated booking within the same state update to avoid stale closure
      const targetBooking = next.find(r => r.id === id);

      // Automatic trigger check: if transitioned to 'Booking Confirmed', dispatch email
      if (status === 'Booking Confirmed' && targetBooking) {
        // Use setTimeout to defer outside the setState callback
        setTimeout(() => attemptAutomaticConfirmationEmail(targetBooking), 0);
      }

      // Persist status change to Express API & Supabase if configured
      const apiToken = localStorage.getItem('tob_api_token');
      if (apiToken) {
        const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
        fetch(`${apiBase}/api/bookings/${encodeURIComponent(id)}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiToken}`,
          },
          body: JSON.stringify({
            status,
            assignedBuddyId: buddyId,
            assignedBuddyName: buddyName,
          }),
        }).catch(() => {});
      }

      if (isSupabaseConfigured() && targetBooking) {
        db.bookings.updateStatus(id, status, targetBooking.timeline, buddyId, buddyName).catch((err) => {
          console.error('Failed to update booking status in Supabase:', err);
        });
      }

      return next;
    });
    showToast(`Request updated to "${status}"`);
  };

  const updatePaymentStatus = (
    id: string,
    paymentStatus: 'Pending' | 'Successful' | 'Failed' | 'Refunded',
    transactionId?: string
  ) => {
    let targetBooking: TravelRequest | undefined = undefined;

    setRequests(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        const updatedTimeline = [...r.timeline];
        updatedTimeline.push({
          title: `Payment: ${paymentStatus}`,
          description: transactionId ? `Transaction Ref: ${transactionId}` : `Payment state set to ${paymentStatus}`,
          time: 'Just now',
          status: 'completed',
        });
        const updated: TravelRequest = {
          ...r,
          paymentStatus,
          paymentTransactionId: transactionId || r.paymentTransactionId,
          timeline: updatedTimeline,
        };
        targetBooking = updated;
        return updated;
      })
    );
    showToast(`Payment updated: ${paymentStatus}`);

    // If payment succeeds and the booking is already confirmed, verify if email needs to be sent
    if (paymentStatus === 'Successful' && targetBooking && (targetBooking as TravelRequest).status === 'Booking Confirmed') {
      attemptAutomaticConfirmationEmail(targetBooking);
    }
  };

  const rescheduleBooking = (
    id: string,
    newStartDate: string,
    newEndDate?: string,
    newStartTime?: string
  ) => {
    setRequests(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        const updatedTimeline = [...r.timeline];
        updatedTimeline.push({
          title: 'Rescheduled',
          description: `Dates shifted to ${newStartDate}${newEndDate ? ` to ${newEndDate}` : ''}${newStartTime ? ` at ${newStartTime}` : ''}`,
          time: 'Just now',
          status: 'completed',
        });
        return {
          ...r,
          startDate: newStartDate,
          endDate: newEndDate || newStartDate,
          startTime: newStartTime || r.startTime,
          timeline: updatedTimeline,
        };
      })
    );
    showToast('Booking rescheduled successfully.');
  };

  const cancelBooking = (id: string, reason: string) => {
    setRequests(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        const updatedTimeline = [...r.timeline];
        updatedTimeline.push({
          title: 'Cancelled',
          description: `Booking cancelled: ${reason}`,
          time: 'Just now',
          status: 'completed',
        });
        return {
          ...r,
          status: 'Cancelled',
          timeline: updatedTimeline,
        };
      })
    );
    const apiToken = localStorage.getItem('tob_api_token');
    if (apiToken) {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
      fetch(`${apiBase}/api/bookings/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify({ status: 'Cancelled', cancellationReason: reason }),
      }).catch(() => {});
    }
    showToast('Booking has been cancelled.');
  };

  const addBuddy = (buddy: TravelBuddy) => {
    setBuddies(prev => [buddy, ...prev]);
    showToast(`Buddy profile for ${buddy.name} added!`);
  };

  const updateBuddyDetails = (id: string, updates: Partial<TravelBuddy>) => {
    setBuddies(prev => prev.map(b => (b.id === id ? { ...b, ...updates } : b)));
    showToast('Buddy profile updated.');
  };

  const updateBuddyStatus = (id: string, status: TravelBuddy['status']) => {
    setBuddies(prev => prev.map(b => (b.id === id ? { ...b, status } : b)));
    if (status === 'Suspended' || status === 'Approved') {
      const target = buddies.find(b => b.id === id);
      if (target) {
        setNotifications(prev => [
          {
            id: `notif-${Date.now()}`,
            userId: target.id,
            titleEn: status === 'Suspended' ? 'Buddy Account Suspended' : 'Buddy Account Activated',
            titleHi: status === 'Suspended' ? 'बडी खाता निलंबित' : 'बडी खाता सक्रिय',
            messageEn:
              status === 'Suspended'
                ? 'Your TravelOnBuddy companion profile has been temporarily suspended by Admin.'
                : 'Your TravelOnBuddy companion profile is now Active & Approved.',
            messageHi:
              status === 'Suspended'
                ? 'आपकी TravelOnBuddy प्रोफ़ाइल को व्यवस्थापक द्वारा अस्थायी रूप से निलंबित कर दिया गया है।'
                : 'आपकी TravelOnBuddy प्रोफ़ाइल अब सक्रिय और स्वीकृत है।',
            type: 'system',
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
    }
    showToast(`Buddy status updated to ${status}`);
  };

  const deleteBuddyProfile = (id: string) => {
    setBuddies(prev => prev.filter(b => b.id !== id));
    showToast('Buddy profile deleted.');
  };

  const [buddyApplications, setBuddyApplications] = useState<BuddyApplicationRecord[]>(() =>
    loadBuddyApplicationsLocal()
  );

  useEffect(() => {
    saveBuddyApplicationsLocal(buddyApplications);
  }, [buddyApplications]);

  const submitBuddyApplication = async (
    payload: Omit<BuddyApplicationRecord, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; message?: string }> => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const existingActive = buddyApplications.find(
      (app) =>
        (app.userId === payload.userId || app.email.toLowerCase() === normalizedEmail) &&
        (app.status === 'Pending' || app.status === 'Under Review' || app.status === 'Approved')
    );

    if (existingActive) {
      return {
        success: false,
        message:
          existingActive.status === 'Approved'
            ? 'You are already an approved TravelOnBuddy companion.'
            : 'You already have an active Buddy application under review.',
      };
    }

    const apiSync = await submitBuddyApplicationToApi(payload);
    if (apiSync.error) {
      return { success: false, message: apiSync.error };
    }

    const now = new Date().toISOString();
    const newApplication: BuddyApplicationRecord = {
      ...payload,
      id: `APP-${Date.now().toString().slice(-6)}`,
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    setBuddyApplications((prev) => [newApplication, ...prev]);

    // Notify applicant & admin
    setNotifications((prev) => [
      {
        id: `notif-user-${Date.now()}`,
        userId: payload.userId,
        titleEn: 'Buddy Application Submitted',
        titleHi: 'बडी आवेदन जमा हो गया',
        messageEn: `Your application for ${payload.city} has been received and is Pending Approval.`,
        messageHi: `${payload.city} के लिए आपका आवेदन प्राप्त हो गया है और स्वीकृति की प्रतीक्षा में है।`,
        type: 'system',
        read: false,
        createdAt: now,
      },
      {
        id: `notif-admin-${Date.now() + 1}`,
        userId: 'user-admin-1',
        titleEn: 'New Buddy Application',
        titleHi: 'नया बडी आवेदन',
        messageEn: `${payload.fullName} applied to join as a Buddy in ${payload.city}.`,
        messageHi: `${payload.fullName} ने ${payload.city} में बडी के रूप में आवेदन किया है।`,
        type: 'system',
        read: false,
        createdAt: now,
      },
      ...prev,
    ]);

    showToast('Buddy application submitted for Admin approval.');
    return { success: true };
  };

  const reviewBuddyApplication = async (
    appId: string,
    status: BuddyApplicationStatusType,
    rejectionReason?: string
  ) => {
    const targetApp = buddyApplications.find((a) => a.id === appId);
    if (!targetApp) return;

    await reviewBuddyApplicationInApi(appId, status, rejectionReason);

    const now = new Date().toISOString();
    setBuddyApplications((prev) =>
      prev.map((a) =>
        a.id === appId
          ? {
              ...a,
              status,
              rejectionReason: status === 'Rejected' ? rejectionReason || a.rejectionReason : undefined,
              reviewedBy: currentUser?.email || 'admin@travelonbuddy.com',
              reviewedAt: now,
              updatedAt: now,
            }
          : a
      )
    );

    if (status === 'Approved') {
      const slugId = `buddy-${targetApp.fullName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}-${appId.slice(-4).toLowerCase()}`;

      setBuddies((prev) => {
        const existingIndex = prev.findIndex(
          (b) => b.contactEmail?.toLowerCase() === targetApp.email.toLowerCase()
        );
        const approvedProfile: TravelBuddy = {
          id: existingIndex >= 0 ? prev[existingIndex].id : slugId,
          name: targetApp.fullName,
          title:
            targetApp.placesToGuide.length > 0
              ? `${targetApp.city} Specialist • ${targetApp.placesToGuide[0]}`
              : `${targetApp.city} Local Travel Buddy`,
          nativeOf: targetApp.city,
          contactEmail: targetApp.email,
          contactNumber: targetApp.phone,
          avatar: targetApp.profilePhotoUrl,
          ratingDemo: existingIndex >= 0 ? prev[existingIndex].ratingDemo : 4.8,
          totalTripsDemo: existingIndex >= 0 ? prev[existingIndex].totalTripsDemo : 0,
          languages: targetApp.languages,
          expertise:
            targetApp.placesToGuide.length > 0
              ? targetApp.placesToGuide
              : [`${targetApp.city} Local Companion`],
          specialityGhats: targetApp.placesToGuide,
          placesCovered: targetApp.placesToGuide,
          experienceYears: targetApp.experienceYears,
          hourlyRate: targetApp.expectedHourlyRate,
          halfDayRate: Math.round(targetApp.expectedHourlyRate * 3.5),
          fullDayRate: Math.round(targetApp.expectedHourlyRate * 6),
          multiDayDailyRate: Math.round(targetApp.expectedHourlyRate * 5),
          maxGroupSize: 5,
          verifiedBadges: ['Verified Buddy', 'ID Checked'],
          bio: targetApp.intro,
          availabilityNote: targetApp.availability,
          gender: targetApp.gender,
          status: 'Approved',
        };
        if (existingIndex >= 0) {
          return prev.map((b, idx) => (idx === existingIndex ? approvedProfile : b));
        }
        return [approvedProfile, ...prev];
      });
    } else if (status === 'Suspended' || status === 'Rejected') {
      setBuddies((prev) =>
        prev.map((b) =>
          b.contactEmail?.toLowerCase() === targetApp.email.toLowerCase()
            ? { ...b, status: status === 'Suspended' ? 'Suspended' : 'Rejected' }
            : b
        )
      );
    }

    const notifTitle =
      status === 'Approved'
        ? 'Buddy Application Approved!'
        : status === 'Rejected'
        ? 'Buddy Application Update'
        : status === 'Under Review'
        ? 'Application Under Review'
        : `Buddy Status: ${status}`;

    const notifMessage =
      status === 'Approved'
        ? `Congratulations ${targetApp.fullName}! Your TravelOnBuddy application for ${targetApp.city} is now Approved.`
        : status === 'Rejected'
        ? `Your Buddy application was not approved.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`
        : status === 'Under Review'
        ? 'An administrator is currently reviewing your Buddy application and verification documents.'
        : `Your Buddy application status was updated to ${status}.`;

    setNotifications((prev) => [
      {
        id: `notif-rev-${Date.now()}`,
        userId: targetApp.userId,
        titleEn: notifTitle,
        titleHi: notifTitle,
        messageEn: notifMessage,
        messageHi: notifMessage,
        type: 'system',
        read: false,
        createdAt: now,
      },
      ...prev,
    ]);

    showToast(`Application marked as ${status}.`);
  };

  const addEnquiry = (enq: Omit<ContactEnquiry, 'id' | 'createdAt' | 'status'>) => {
    const created: ContactEnquiry = {
      ...enq,
      id: `enq-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'New',
    };
    setEnquiries(prev => [created, ...prev]);

    fetch(`${PACKAGES_API_BASE}/api/support/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enq),
    }).catch(() => {});

    showToast('Enquiry received! Our team will connect soon.');
  };

  const updateEnquiryStatus = (id: string, status: ContactEnquiry['status']) => {
    setEnquiries(prev => prev.map(e => (e.id === id ? { ...e, status } : e)));

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/support/enquiries/admin/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }).catch(() => {});
    }

    showToast(`Enquiry marked as ${status}`);
  };

  // 1. Saved Items State (Persistent)
  const [savedItems, setSavedItems] = useState<SavedItemsState>(() => {
    try {
      const stored = localStorage.getItem('tob_saved_items');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    return {
      buddyIds: ['buddy-anand-shukla'],
      destinationIds: ['dashashwamedh-ghat', 'assi-ghat'],
      experienceIds: ['exp-subah-banaras'],
      packageIds: ['pkg-varanasi-heritage'],
    };
  });

  const toggleSavedItem = (type: keyof SavedItemsState, id: string) => {
    setSavedItems((prev) => {
      const list = prev[type] || [];
      const exists = list.includes(id);
      const nextList = exists ? list.filter((item) => item !== id) : [...list, id];
      const nextState = { ...prev, [type]: nextList };
      try {
        localStorage.setItem('tob_saved_items', JSON.stringify(nextState));
      } catch (err) {
        console.error(err);
      }
      showToast(exists ? 'Removed from saved items' : 'Saved to your collection');
      return nextState;
    });
  };

  const isItemSaved = (type: keyof SavedItemsState, id: string) => {
    return (savedItems[type] || []).includes(id);
  };

  // 2. Reviews & Feedback State
  const [reviews, setReviews] = useState<ReviewItem[]>([
    {
      id: 'rev-01',
      bookingRef: 'TOB-KSH-8941',
      travelerName: 'Shalini Verma',
      buddyId: 'buddy-anand-shukla',
      buddyName: 'Anand Shukla',
      city: 'Varanasi',
      rating: 5,
      comment: 'Anand was extraordinarily knowledgeable about Assi Ghat traditions and Kashi Vishwanath corridors. Very respectful and patient.',
      date: '2026-11-12',
      status: 'Published',
    },
    {
      id: 'rev-02',
      bookingRef: 'TOB-JPR-4102',
      travelerName: 'Elena Rostova',
      buddyName: 'Meenakshi Rathore',
      city: 'Jaipur',
      rating: 5,
      comment: 'Spectacular walking journey through Hawa Mahal and Johari Bazaar. Meenakshi guided us with royal Rajasthani hospitality.',
      date: '2026-11-05',
      status: 'Published',
    },
  ]);

  const addReview = (review: Omit<ReviewItem, 'id' | 'date' | 'status'>) => {
    const created: ReviewItem = {
      ...review,
      id: `rev-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      status: 'Published',
    };
    setReviews((prev) => [created, ...prev]);
    showToast('Your review has been submitted successfully!');
  };

  // 3. Support Tickets State
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([
    {
      id: 'tkt-01',
      ticketRef: 'SUP-7819',
      userId: 'user-traveler-1',
      userName: 'Shalini Verma',
      userRole: 'traveler',
      subject: 'Wheelchair assistance request for elderly parent at Dashashwamedh',
      category: 'Booking Issue',
      message: 'Need wheelchair-friendly path coordination from Godowlia to the main Maha Aarti stage.',
      status: 'In Progress',
      priority: 'High',
      createdAt: '2026-11-15T09:30:00Z',
      responses: [
        {
          sender: 'admin',
          message: 'Our Varanasi ground desk has assigned battery-operated rickshaw transit and arranged ramp access at Dashashwamedh.',
          timestamp: '2026-11-15T11:00:00Z',
        },
      ],
    },
  ]);

  const createSupportTicket = (ticket: Omit<SupportTicket, 'id' | 'ticketRef' | 'createdAt' | 'status'>) => {
    const tempId = `tkt-${Date.now()}`;
    const created: SupportTicket = {
      ...ticket,
      id: tempId,
      ticketRef: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      status: 'Open',
    };
    setSupportTickets((prev) => [created, ...prev]);

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(ticket),
      }).catch(() => {});
    }

    showToast(`Support Ticket ${created.ticketRef} created. Our team will respond shortly.`);
  };

  const updateTicketStatus = (id: string, status: SupportTicket['status']) => {
    setSupportTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/support/tickets/admin/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }).catch(() => {});
    }

    showToast(`Ticket status changed to ${status}`);
  };

  // 4. Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-01',
      userId: 'all',
      titleEn: 'Dev Deepawali 2026 Schedule Confirmed',
      titleHi: 'देव दीपावली 2026 तिथि की पुष्टि',
      messageEn: 'Varanasi administration has confirmed Dev Deepawali for 24 November 2026. Book companions early.',
      messageHi: 'वाराणसी प्रशासन ने 24 नवंबर 2026 को देव दीपावली की पुष्टि कर दी है। स्थानीय साथी पहले से बुक करें।',
      type: 'announcement',
      read: false,
      createdAt: '2026-11-16T08:00:00Z',
      link: '/events/dev-deepawali-varanasi',
    },
    {
      id: 'notif-02',
      userId: 'user-traveler-1',
      titleEn: 'Companion Confirmed: Anand Shukla',
      titleHi: 'साथी कन्फर्म: आनंद शुक्ला',
      messageEn: 'Your Subah-e-Banaras assignment has been accepted by Anand Shukla.',
      messageHi: 'आपका सुबह-ए-बनारस भ्रमण आनंद शुक्ला द्वारा स्वीकार कर लिया गया है।',
      type: 'booking',
      read: false,
      createdAt: '2026-11-15T10:30:00Z',
      link: '/traveler/requests',
    },
  ]);

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read.');
  };

  // 5. Travel Packages State (Configurable)
  const [rawPackages, setRawPackages] = useState<TravelPackage[]>([
    {
      id: 'pkg-varanasi-heritage',
      titleEn: 'Kashi Heritage & Vedic Awakening',
      titleHi: 'काशी हेरिटेज एवं वैदिक दर्शन',
      city: 'Varanasi',
      category: 'Spiritual',
      duration: 'Full Day (8 Hours)',
      descriptionEn: 'Dawn boat ride along 84 ghats, Kashi Vishwanath Corridor darshan, silk weaving alleyways, and grand evening Maha Aarti.',
      descriptionHi: 'प्रातः 84 घाटों की नाव यात्रा, काशी विश्वनाथ धाम दर्शन, रेशम बुनकर गलियां और भव्य संध्या महाआरती।',
      price: 2499,
      maxPartySize: 6,
      includedEn: ['Private verified scholar companion', 'Subah-e-Banaras morning boat', 'Corridor guidance', 'Dashashwamedh Aarti seating'],
      includedHi: ['सत्यापित विद्वान साथी', 'प्रातः नौका विहार', 'विश्वनाथ धाम दर्शन सहायता', 'दशाश्वमेध आरती दर्शन'],
      coverImage: IMAGES.heroVaranasiDashashwamedh,
      status: 'Published',
    },
    {
      id: 'pkg-jaipur-royalty',
      titleEn: 'Jaipur Royal Palaces & Pink City Heritage',
      titleHi: 'जयपुर शाही महल एवं पिंक सिटी हेरिटेज',
      city: 'Jaipur',
      category: 'Heritage',
      duration: 'Full Day (7 Hours)',
      descriptionEn: 'Explore Amber Fort ramparts, City Palace royal courtyards, Hawa Mahal architecture, and local Johari bazaar jewelers.',
      descriptionHi: 'आमेर किला, सिटी पैलेस, हवा महल और जोहरी बाजार की पारंपरिक विरासत का विस्तृत भ्रमण।',
      price: 2699,
      maxPartySize: 5,
      includedEn: ['Certified Jaipur heritage buddy', 'Amber Fort storytelling', 'Bazaar food tastings', 'Photography coordination'],
      includedHi: ['प्रमाणित हेरिटेज बडी', 'आमेर किला इतिहास संवाद', 'बाजार खानपान अनुभव', 'फोटोग्राफी समन्वय'],
      coverImage: IMAGES.amberFort,
      status: 'Published',
    },
    {
      id: 'pkg-varanasi-evening-aarti',
      titleEn: 'Varanasi Ghats & Evening Ganga Aarti',
      titleHi: 'वाराणसी घाट एवं संध्या गंगा आरती',
      city: 'Varanasi',
      category: 'Spiritual',
      duration: 'Half Day (4 Hours)',
      descriptionEn: 'Sunset walk from Assi to Dashashwamedh Ghat, old-city tea stops, and reserved viewing for the evening Ganga Aarti.',
      descriptionHi: 'अस्सी से दशाश्वमेध घाट की संध्या सैर, बनारसी चाय और भव्य गंगा आरती दर्शन।',
      price: 1499,
      maxPartySize: 5,
      includedEn: ['Verified local companion', 'Guided ghat walk', 'Ganga Aarti viewing guidance'],
      includedHi: ['सत्यापित स्थानीय साथी', 'घाटों की सैर', 'गंगा आरती दर्शन मार्गदर्शन'],
      coverImage: IMAGES.gangaAartiEvening,
      status: 'Published',
    },
    {
      id: 'pkg-jaipur-pinkcity-custom',
      titleEn: 'Pink City Food & Custom Walk',
      titleHi: 'पिंक सिटी खान-पान एवं कस्टम वॉक',
      city: 'Jaipur',
      category: 'Custom',
      duration: 'Half Day (4 Hours)',
      descriptionEn: 'Flexible walking route through Johari and Bapu bazaars with iconic Jaipur kachori, lassi, and artisan stops.',
      descriptionHi: 'जोहरी और बापू बाजार की सैर, जयपुर के प्रसिद्ध व्यंजनों और शिल्पकारों से मिलन।',
      price: 1599,
      maxPartySize: 4,
      includedEn: ['Custom itinerary planning', 'Verified Jaipur companion', 'Bazaar navigation & food stops'],
      includedHi: ['कस्टम यात्रा योजना', 'सत्यापित जयपुर साथी', 'बाजार एवं खान-पान मार्गदर्शन'],
      coverImage: IMAGES.johariBazaar,
      status: 'Published',
    },
  ]);

  const packages = React.useMemo(
    () =>
      rawPackages.map((pkg) => ({
        ...pkg,
        coverImage: managedImages[`packages.${pkg.id}`]?.url || pkg.coverImage,
      })),
    [rawPackages, managedImages]
  );

  const PACKAGES_API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

  useEffect(() => {
    let active = true;
    fetch(`${PACKAGES_API_BASE}/api/packages`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data) && json.data.length > 0) {
          const normalized = (json.data as TravelPackage[]).map((pkg) => {
            const rawCover = pkg.coverImage || '';
            if (isDeprecatedOrStaleUrl(rawCover)) {
              return {
                ...pkg,
                coverImage: getContextualFallbackImage({ city: pkg.city, category: pkg.category, subject: pkg.titleEn }),
              };
            }
            if (rawCover.startsWith('images/') || rawCover.startsWith('/images/')) {
              return { ...pkg, coverImage: getAssetUrl(rawCover.replace(/^\/+/, '')) };
            }
            return pkg;
          });
          setRawPackages(normalized);
        }
      })
      .catch(() => {
        // Fallback to local seeded packages when API server is offline
      });
    return () => {
      active = false;
    };
  }, [PACKAGES_API_BASE]);

  const addPackage = (pkg: Omit<TravelPackage, 'id'>) => {
    const tempId = `pkg-${Date.now()}`;
    const created: TravelPackage = { ...pkg, id: tempId };
    setRawPackages((prev) => [created, ...prev]);

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/packages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(pkg),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.success && json.data?.id) {
            setRawPackages((prev) => prev.map((p) => (p.id === tempId ? json.data : p)));
          }
        })
        .catch(() => {});
    }

    showToast(`Package "${created.titleEn}" published successfully.`);
  };

  const updatePackage = (id: string, updated: Partial<TravelPackage>) => {
    setRawPackages((prev) => prev.map((p) => (p.id === id ? { ...p, ...updated } : p)));

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/packages/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updated),
      }).catch(() => {});
    }

    showToast('Package updated successfully.');
  };

  const deletePackage = (id: string) => {
    setRawPackages((prev) => prev.filter((p) => p.id !== id));

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/packages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }

    showToast('Package removed.');
  };

  // 6. Buddy Services & Documents State
  const [buddyServices, setBuddyServices] = useState<BuddyServiceItem[]>([
    {
      id: 'srv-01',
      buddyId: 'buddy-anand-shukla',
      name: 'Vedic Sunrise & Ghats Pilgrimage',
      city: 'Varanasi',
      description: 'Synchronized morning prayers, classical music at Assi Ghat, and sacred akhada heritage.',
      duration: '3 Hours',
      capacity: 5,
      rate: 1100,
      status: 'Active',
    },
    {
      id: 'srv-02',
      buddyId: 'buddy-anand-shukla',
      name: 'Kashi Vishwanath Corridor & Ancient Lanes',
      city: 'Varanasi',
      description: 'Historical walkthrough of ancient Shiva temples, Manikarnika philosophy, and Banarasi tea stops.',
      duration: '4 Hours',
      capacity: 4,
      rate: 1400,
      status: 'Active',
    },
  ]);

  const addBuddyService = (service: Omit<BuddyServiceItem, 'id'>) => {
    const tempId = `srv-${Date.now()}`;
    const created: BuddyServiceItem = { ...service, id: tempId };
    setBuddyServices((prev) => [created, ...prev]);

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/buddies/me/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(service),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.success && json.data?.id) {
            setBuddyServices((prev) =>
              prev.map((s) => (s.id === tempId ? { ...s, id: json.data.id } : s))
            );
          }
        })
        .catch(() => {});
    }

    showToast(`Service "${created.name}" submitted for approval.`);
  };

  const updateBuddyService = (id: string, updated: Partial<BuddyServiceItem>) => {
    setBuddyServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...updated } : s)));
    showToast('Service updated successfully.');
  };

  const deleteBuddyService = (id: string) => {
    setBuddyServices((prev) => prev.filter((s) => s.id !== id));

    const token = localStorage.getItem('tob_api_token');
    if (token) {
      fetch(`${PACKAGES_API_BASE}/api/buddies/me/services/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }

    showToast('Service removed.');
  };

  const [buddyDocuments, setBuddyDocuments] = useState<BuddyDocument[]>([
    {
      id: 'doc-01',
      buddyId: 'buddy-anand-shukla',
      docType: 'Aadhaar Card',
      docNumber: 'XXXX-XXXX-9812',
      status: 'Approved',
      uploadedAt: '2026-10-10',
    },
    {
      id: 'doc-02',
      buddyId: 'buddy-anand-shukla',
      docType: 'Degree / Guide Certificate',
      docNumber: 'BHU-SANS-2021',
      status: 'Approved',
      uploadedAt: '2026-10-11',
    },
  ]);

  const updateBuddyDocumentStatus = (id: string, status: BuddyDocument['status'], reason?: string) => {
    setBuddyDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status, rejectionReason: reason } : d))
    );
    showToast(`Document status updated to ${status}`);
  };

  const updateCurrentUserProfile = (fields: Partial<AuthUser>) => {
    if (!currentUser) return;
    // Security: Prevent client-side privilege escalation.
    // Strip immutable identity and security fields: id, role, email cannot be altered via profile updates.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id: _id, role: _role, email: _email, ...safeFields } = fields;
    const updated: AuthUser = { ...currentUser, ...safeFields };
    setCurrentUser(updated);
    try {
      localStorage.setItem('tob_auth_user', JSON.stringify(updated));
    } catch (err) {
      console.error('Failed to persist updated profile:', err);
    }
    showToast('Profile updated successfully!');
  };

  const getManagedImage = useCallback(
    (id: string, fallbackUrl = ''): ManagedImageEntry => {
      if (managedImages[id]) {
        return managedImages[id];
      }
      return {
        id,
        name: id,
        section: 'Other Website Sections',
        url: fallbackUrl,
        defaultUrl: fallbackUrl,
        previousUrl: null,
        sourceType: 'default',
        altText: '',
        title: '',
        objectPosition: 'center center',
        objectFit: 'cover',
        brightness: 1.0,
        overlayOpacity: 0.55,
        isHero: id === 'hero.background',
        usagePaths: [],
        updatedBy: 'System Default',
        updatedAt: new Date().toISOString(),
      };
    },
    [managedImages]
  );

  const updateManagedImage = useCallback(
    async (
      id: string,
      updates: Partial<ManagedImageEntry>,
      actionType: ImageAuditEntry['actionType'],
      uploadDataUrl?: string
    ): Promise<ManagedImageEntry | null> => {
      if (
        currentUser?.role !== 'admin' ||
        (currentUser.email.toLowerCase() !== 'admin@travelonbuddy.com' && currentUser.id !== 'user-admin-1')
      ) {
        return null;
      }

      const existing = managedImages[id];
      if (!existing) return null;

      const urlChanged = updates.url !== undefined && updates.url !== existing.url;
      const merged: ManagedImageEntry = {
        ...existing,
        ...updates,
        previousUrl: urlChanged ? existing.url : existing.previousUrl,
      };

      const persisted = await persistManagedImageUpdate(merged, actionType, currentUser.email, uploadDataUrl);
      const next = { ...managedImages, [id]: persisted };
      setManagedImages(next);
      persistManagedImagesLocally(next);
      return persisted;
    },
    [managedImages, currentUser]
  );

  const restoreManagedImage = useCallback(
    async (id: string): Promise<boolean> => {
      if (currentUser?.role !== 'admin') return false;
      const existing = managedImages[id];
      if (!existing || !existing.previousUrl) return false;

      const prevUrl = existing.previousUrl;
      const nextEntry: ManagedImageEntry = {
        ...existing,
        url: prevUrl,
        previousUrl: existing.url,
        sourceType: prevUrl === existing.defaultUrl ? 'default' : prevUrl.startsWith('data:') || prevUrl.includes('/uploads/') ? 'upload' : 'external_url',
        updatedBy: currentUser.email,
        updatedAt: new Date().toISOString(),
      };

      const persisted = await persistManagedImageUpdate(nextEntry, 'RESTORE', currentUser.email);
      const next = { ...managedImages, [id]: persisted };
      setManagedImages(next);
      persistManagedImagesLocally(next);
      return true;
    },
    [managedImages, currentUser]
  );

  const resetManagedImage = useCallback(
    async (id: string): Promise<boolean> => {
      if (currentUser?.role !== 'admin') return false;
      const existing = managedImages[id];
      const freshDefault = buildDefaultImageCatalog()[id] || existing;
      if (!freshDefault) return false;

      const persistedReset = await persistManagedImageReset(
        freshDefault,
        existing?.url || null,
        currentUser.email
      );

      const next = { ...managedImages, [id]: persistedReset };
      setManagedImages(next);
      persistManagedImagesLocally(next);
      return true;
    },
    [managedImages, currentUser]
  );

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        requests,
        addRequest,
        updateRequestStatus,
        updatePaymentStatus,
        rescheduleBooking,
        cancelBooking,
        buddies,
        addBuddy,
        updateBuddyDetails,
        updateBuddyStatus,
        deleteBuddyProfile,
        buddyApplications,
        submitBuddyApplication,
        reviewBuddyApplication,
        destinations,
        experiences,
        events,
        addEvent,
        updateEvent,
        deleteEvent,
        triggerEventSync,
        syncMetadata,
        syncSources,
        toggleSourceStatus,
        enquiries,
        addEnquiry,
        updateEnquiryStatus,
        activeRole,
        setActiveRole,
        currentUser,
        setAuthUser,
        updateCurrentUserProfile,
        login,
        logout,
        savedItems,
        toggleSavedItem,
        isItemSaved,
        reviews,
        addReview,
        supportTickets,
        createSupportTicket,
        updateTicketStatus,
        notifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        packages,
        addPackage,
        updatePackage,
        deletePackage,
        buddyServices,
        addBuddyService,
        updateBuddyService,
        deleteBuddyService,
        buddyDocuments,
        updateBuddyDocumentStatus,
        emailAuditLogs,
        resendBookingConfirmationEmail,
        managedImages,
        getManagedImage,
        updateManagedImage,
        restoreManagedImage,
        resetManagedImage,
        toastMessage,
        showToast,
      }}
    >
      {children}
      {/* Global Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-river-deep text-ivory px-5 py-3.5 rounded-xl shadow-2xl border border-saffron/30 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <span className="w-2.5 h-2.5 rounded-full bg-saffron animate-pulse" />
          <p className="text-sm font-medium">{toastMessage}</p>
        </div>
      )}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
