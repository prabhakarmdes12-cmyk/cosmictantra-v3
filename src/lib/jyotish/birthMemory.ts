'use client';

export interface StoredBirthProfile {
  name: string;
  birthDate: string;
  birthTime: string;
  locationName: string;
  latitude: number;
  longitude: number;
  timezone: number;
  timezoneId?: string;
}

const STORAGE_KEY = 'ct_v2_last_birth_profile';

export function readStoredBirthProfile(): StoredBirthProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBirthProfile>;
    if (!parsed || typeof parsed.birthDate !== 'string' || !parsed.birthDate) return null;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Seeker',
      birthDate: parsed.birthDate,
      birthTime: typeof parsed.birthTime === 'string' && parsed.birthTime ? parsed.birthTime : '06:45',
      locationName:
        typeof parsed.locationName === 'string' && parsed.locationName
          ? parsed.locationName
          : 'Varanasi, Uttar Pradesh',
      latitude: typeof parsed.latitude === 'number' && Number.isFinite(parsed.latitude) ? parsed.latitude : 25.3176,
      longitude: typeof parsed.longitude === 'number' && Number.isFinite(parsed.longitude) ? parsed.longitude : 82.9739,
      timezone: typeof parsed.timezone === 'number' && Number.isFinite(parsed.timezone) ? parsed.timezone : 5.5,
      timezoneId: typeof parsed.timezoneId === 'string' && parsed.timezoneId.trim()
        ? parsed.timezoneId
        : undefined,
    };
  } catch {
    return null;
  }
}

export function saveStoredBirthProfile(profile: StoredBirthProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export async function fetchAuthenticatedProfiles(): Promise<{ authenticated: boolean; profiles: any[] }> {
  try {
    const sessionRes = await fetch('/api/v2/auth/session', { cache: 'no-store' });
    if (!sessionRes.ok) return { authenticated: false, profiles: [] };
    const sessionJson = await sessionRes.json();
    if (!sessionJson?.authenticated) {
      return { authenticated: false, profiles: [] };
    }
    const profRes = await fetch('/api/v2/profiles', { cache: 'no-store' });
    if (!profRes.ok) return { authenticated: true, profiles: [] };
    const profJson = await profRes.json();
    return { authenticated: true, profiles: profJson.profiles ?? [] };
  } catch {
    return { authenticated: false, profiles: [] };
  }
}
