export interface PanchangResult {
  date: string;
  tithi: { index: number; name: string; paksha: string; meaning: string };
  nakshatra: { name: string; pada: number; index: number };
  yoga: { name: string; index: number };
  karana: { name: string };
  vara: { day: string; planet: string; color: string; quality: string };
  rahuKala: { start: string; end: string };
  sunrise: string;
  sunset: string;
  personalEnergy?: any;
}

/** Location accepted by the canonical Panchang engine behind this bridge. */
export interface PanchangLocationOptions {
  lat?: number;
  lng?: number;
  lon?: number;
  tz?: number;
  /** IANA zone; takes precedence over the legacy numeric offset. */
  timezoneId?: string;
  timeZone?: string;
  name?: string;
}

export function calculatePanchang(
  date?: Date,
  options?: PanchangLocationOptions
): PanchangResult;
export function calculatePanchang(
  date?: Date,
  latitude?: number,
  longitude?: number,
  tzOffset?: number,
  birthNakshatraIndex?: number | null,
  birthRasiIndex?: number | null
): PanchangResult;
