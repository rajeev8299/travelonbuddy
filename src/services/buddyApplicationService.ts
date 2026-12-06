export type BuddyApplicationStatusType =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Suspended';

export interface BuddyApplicationRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  profilePhotoUrl: string;
  city: 'Varanasi' | 'Jaipur';
  address: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  languages: string[];
  intro: string;
  experienceYears: number;
  experienceSummary: string;
  placesToGuide: string[];
  availability: string;
  expectedHourlyRate: number;
  docType: string;
  docFileName: string;
  docPrivateDataUrl?: string; // Stored privately; never exposed in public listings
  status: BuddyApplicationStatusType;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_APPS_KEY = 'tob_buddy_applications_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

const DEFAULT_SEED_APPLICATIONS: BuddyApplicationRecord[] = [
  {
    id: 'APP-2026-901',
    userId: 'usr-applicant-901',
    fullName: 'Manavendra Nath Pandey',
    email: 'manavendra.pandey@example.com',
    phone: '+91 94152 11890',
    profilePhotoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=85',
    city: 'Varanasi',
    address: 'Bhelupur, Near Assi Road, Varanasi, Uttar Pradesh 221005',
    dateOfBirth: '1994-05-14',
    gender: 'Male',
    languages: ['English', 'Hindi', 'Sanskrit'],
    intro:
      'Fluent in English, Hindi, and Sanskrit. Experienced with Vedic oral traditions, Kashi Vishwanath Dham iconography, and old city boat routes.',
    experienceYears: 4,
    experienceSummary: 'MA Sanskrit Epigraphy (BHU), 4 years guiding heritage scholars and solo travelers.',
    placesToGuide: ['Assi Ghat', 'Dashashwamedh Ghat', 'Kashi Vishwanath Dham'],
    availability: 'Morning & Evening Slots (Daily)',
    expectedHourlyRate: 500,
    docType: 'Aadhaar / Government ID',
    docFileName: 'aadhaar_verified_901.pdf',
    status: 'Pending',
    createdAt: '2026-11-20T09:30:00.000Z',
    updatedAt: '2026-11-20T09:30:00.000Z',
  },
];

export function loadBuddyApplicationsLocal(): BuddyApplicationRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_APPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_SEED_APPLICATIONS;
}

export function saveBuddyApplicationsLocal(apps: BuddyApplicationRecord[]): void {
  try {
    localStorage.setItem(STORAGE_APPS_KEY, JSON.stringify(apps));
  } catch (err) {
    console.warn('Failed to persist buddy applications locally:', err);
  }
}

export async function submitBuddyApplicationToApi(
  payload: Omit<BuddyApplicationRecord, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<{ synced: boolean; error?: string }> {
  const token = localStorage.getItem('tob_api_token');
  if (!token) return { synced: false };

  try {
    const res = await fetch(`${API_BASE}/api/buddy-applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        profilePhotoUrl: payload.profilePhotoUrl,
        city: payload.city,
        address: payload.address,
        dateOfBirth: payload.dateOfBirth,
        gender: payload.gender,
        languages: payload.languages,
        intro: payload.intro,
        experienceYears: payload.experienceYears,
        experienceSummary: payload.experienceSummary,
        placesToGuide: payload.placesToGuide,
        availability: payload.availability,
        expectedHourlyRate: payload.expectedHourlyRate,
        docType: payload.docType,
        docDataUrl: payload.docPrivateDataUrl,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      return { synced: false, error: json.error || 'Application rejected by server' };
    }
    return { synced: true };
  } catch {
    return { synced: false };
  }
}

export async function reviewBuddyApplicationInApi(
  appId: string,
  status: BuddyApplicationStatusType,
  rejectionReason?: string
): Promise<boolean> {
  const token = localStorage.getItem('tob_api_token');
  if (!token) return false;
  try {
    const res = await fetch(`${API_BASE}/api/buddy-applications/admin/${encodeURIComponent(appId)}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status, rejectionReason }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
