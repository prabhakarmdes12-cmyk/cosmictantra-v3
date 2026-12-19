/**
 * Civil-time primitives for location-aware calculations.
 *
 * A civil date/time has no instant until a zone is supplied.  This module
 * keeps the two representations explicit: `Date` is always an absolute
 * instant, while a `YYYY-MM-DD[THH:mm[:ss]]` string is local wall time.
 * Numeric offsets are retained for legacy callers; IANA zone names use the
 * runtime's time-zone database.
 */

export type CivilTimeZone = string | number;

export interface CivilDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number;
  minute: number;
  second: number;
  weekday: number; // 0=Sunday ... 6=Saturday
}

export class CivilTimeError extends Error {
  readonly code: 'CIVIL_TIME_INVALID' | 'CIVIL_TIME_NONEXISTENT' | 'CIVIL_TIME_AMBIGUOUS';

  constructor(code: CivilTimeError['code'], message: string) {
    super(message);
    this.name = 'CivilTimeError';
    this.code = code;
  }
}

const WALL_TIME_RE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;
const OFFSET_RE = /^([+-])(\d{2}):?(\d{2})$/;

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

function utcMs(year: number, month: number, day: number, hour = 0, minute = 0, second = 0, millisecond = 0): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, millisecond);
  return date.getTime();
}

function parseFixedOffset(zone: number | string): number | null {
  if (typeof zone === 'number') {
    if (!Number.isFinite(zone) || Math.abs(zone) > 14) return null;
    return zone;
  }
  if (typeof zone !== 'string') return null;
  const value = zone.trim();
  if (/^(?:UTC|Etc\/UTC|Z)$/i.test(value)) return 0;
  const match = value.match(OFFSET_RE);
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return null;
  const offset = hours + minutes / 60;
  return match[1] === '-' ? -offset : offset;
}

/** True for a fixed numeric offset or an IANA zone accepted by Intl. */
export function isValidCivilTimeZone(zone: CivilTimeZone): boolean {
  if (parseFixedOffset(zone) !== null) return true;
  if (typeof zone !== 'string' || !zone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

function assertZone(zone: CivilTimeZone): void {
  if (!isValidCivilTimeZone(zone)) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', `Invalid civil-time zone: ${String(zone)}`);
  }
}

function zonedParts(date: Date, zone: CivilTimeZone): Omit<CivilDateParts, 'weekday'> {
  assertZone(zone);
  if (Number.isNaN(date.getTime())) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', 'Cannot read an invalid Date');
  }

  const fixedOffset = parseFixedOffset(zone);
  if (fixedOffset !== null) {
    const shifted = new Date(date.getTime() + fixedOffset * 3600000);
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
      second: shifted.getUTCSeconds(),
    };
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone as string,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((part) => part.type === type)?.value;
    if (!value) throw new CivilTimeError('CIVIL_TIME_INVALID', `Missing ${type} in zoned date`);
    return value;
  };
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    second: Number(get('second')),
  };
}

/** Read the civil fields of an absolute instant in the supplied zone. */
export function getCivilDateParts(date: Date, zone: CivilTimeZone): CivilDateParts {
  const parts = zonedParts(date, zone);
  return {
    ...parts,
    weekday: new Date(utcMs(parts.year, parts.month, parts.day)).getUTCDay(),
  };
}

/** UTC offset in hours at an absolute instant (including DST, when applicable). */
export function getCivilTimeZoneOffsetHours(date: Date, zone: CivilTimeZone): number {
  const fixedOffset = parseFixedOffset(zone);
  if (fixedOffset !== null) {
    assertZone(zone);
    return fixedOffset;
  }
  const local = zonedParts(date, zone);
  // Intl returns whole seconds; discard sub-second precision before
  // calculating the offset so a Date with milliseconds cannot introduce a
  // spurious fractional offset.
  const instantMs = Math.floor(date.getTime() / 1000) * 1000;
  return (utcMs(local.year, local.month, local.day, local.hour, local.minute, local.second) - instantMs) / 3600000;
}

function parseWallTime(value: string): { year: number; month: number; day: number; hour: number; minute: number; second: number; millisecond: number; ms: number } {
  const match = value.match(WALL_TIME_RE);
  if (!match) throw new CivilTimeError('CIVIL_TIME_INVALID', `Expected local YYYY-MM-DD[THH:mm[:ss]] time, received ${value}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  const second = Number(match[6] ?? 0);
  const millisecond = Number((match[7] ?? '').padEnd(3, '0') || 0);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', `Invalid local civil time: ${value}`);
  }
  const ms = utcMs(year, month, day, hour, minute, second, millisecond);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day ||
      check.getUTCHours() !== hour || check.getUTCMinutes() !== minute || check.getUTCSeconds() !== second) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', `Invalid local civil calendar date: ${value}`);
  }
  return { year, month, day, hour, minute, second, millisecond, ms };
}

function sameWallTime(left: ReturnType<typeof zonedParts>, wall: ReturnType<typeof parseWallTime>): boolean {
  return left.year === wall.year && left.month === wall.month && left.day === wall.day &&
    left.hour === wall.hour && left.minute === wall.minute && left.second === wall.second;
}

/**
 * Resolve local wall time to an absolute instant.
 *
 * Zero or multiple matching offsets are errors: a nonexistent DST time must
 * not silently move, and an ambiguous repeated time must not be guessed.
 */
export function civilDateTimeToUtc(value: string, zone: CivilTimeZone): Date {
  const wall = parseWallTime(value);
  const fixedOffset = parseFixedOffset(zone);
  if (fixedOffset !== null) {
    assertZone(zone);
    return new Date(wall.ms - fixedOffset * 3600000);
  }
  assertZone(zone);

  // Candidate offsets around the wall time cover ordinary DST transitions.
  // Sampling is deliberately broad enough for date-line and historical shifts.
  const offsets = new Set<number>();
  for (const days of [-2, -1, 0, 1, 2]) {
    const sample = new Date(wall.ms + days * 86400000);
    offsets.add(getCivilTimeZoneOffsetHours(sample, zone as string));
  }
  const candidates = [...offsets].map((offset) => new Date(wall.ms - offset * 3600000))
    .filter((candidate) => sameWallTime(zonedParts(candidate, zone as string), wall));
  const unique = [...new Map(candidates.map((candidate) => [candidate.getTime(), candidate])).values()];
  if (unique.length === 0) {
    throw new CivilTimeError('CIVIL_TIME_NONEXISTENT', `Local time does not exist in ${zone}: ${value}`);
  }
  if (unique.length > 1) {
    throw new CivilTimeError('CIVIL_TIME_AMBIGUOUS', `Local time is ambiguous in ${zone}: ${value}`);
  }
  return unique[0];
}

/** Format an absolute instant as local date/time fields in a zone. */
export function formatCivilDateTime(date: Date, zone: CivilTimeZone): string {
  const p = getCivilDateParts(date, zone);
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
}

/** Format only the local calendar date, never the host machine's date. */
export function formatCivilDate(date: Date, zone: CivilTimeZone): string {
  const p = getCivilDateParts(date, zone);
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`;
}

/**
 * Parse a date input without consulting the host zone.  Date-only and
 * wall-time strings are civil time in `zone` (date-only means local noon);
 * strings carrying Z or a numeric offset are absolute instants.
 */
export function civilDateInputToUtc(value: string, zone: CivilTimeZone): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return civilDateAtNoon(value, zone);
  const wallTime = value.match(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/);
  const explicitInstant = value.match(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i);
  if (wallTime) return civilDateTimeToUtc(value.replace(' ', 'T'), zone);
  if (explicitInstant) {
    // Date.parse normalizes some invalid calendar dates (for example Feb 30)
    // instead of rejecting them. Validate the civil date before parsing the
    // absolute instant so invalid input cannot silently become a valid one.
    parseWallTime(`${value.slice(0, 10)}T00:00:00`);
    const parsed = new Date(value.replace(' ', 'T'));
    if (Number.isNaN(parsed.getTime())) {
      throw new CivilTimeError('CIVIL_TIME_INVALID', `Invalid ISO instant: ${value}`);
    }
    return parsed;
  }
  throw new CivilTimeError('CIVIL_TIME_INVALID', `Unsupported civil date input: ${value}`);
}

/** Construct the stable local-noon sample of a YYYY-MM-DD civil date. */
export function civilDateAtNoon(dateString: string, zone: CivilTimeZone): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', `Expected YYYY-MM-DD civil date, received ${dateString}`);
  }
  return civilDateTimeToUtc(`${dateString}T12:00:00`, zone);
}

/**
 * Add calendar days to an absolute instant and return local noon on the
 * resulting civil date.  This avoids fixed-86400000-second arithmetic over
 * DST transitions and normalizes month/year boundaries.
 */
export function addCivilDays(date: Date, days: number, zone: CivilTimeZone): Date {
  if (!Number.isInteger(days)) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', `Civil-day offset must be an integer: ${days}`);
  }
  const local = getCivilDateParts(date, zone);
  return civilHourToUtc(local.year, local.month - 1, local.day + days, 12, zone);
}

/**
 * Convert a decimal local hour to a Date.  `month` is zero-based, matching
 * the JavaScript Date API used by the calendar engines.  Rounding is done
 * on the complete wall-time value so `:60` seconds and day/month rollover
 * are handled instead of producing an invalid civil-time string.
 */
export function civilHourToUtc(year: number, month: number, day: number, hour: number, zone: CivilTimeZone): Date {
  if (!Number.isFinite(hour)) {
    throw new CivilTimeError('CIVIL_TIME_INVALID', `Invalid local hour: ${hour}`);
  }
  const wallMs = utcMs(year, month + 1, day) + Math.round(hour * 3600000);
  const wall = new Date(wallMs);
  const value = `${pad(wall.getUTCFullYear(), 4)}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}T${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}:${pad(wall.getUTCSeconds())}`;
  return civilDateTimeToUtc(value, zone);
}
