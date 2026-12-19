import { calculateMonthPanchang } from '../../src/engines/monthlyPanchangEngine';
import { resolveConversationalDate, formatDateISO } from '../../src/lib/ai/dateIntelligence';
import { calculateCelestialEphemeris } from '../../src/lib/jyotish/celestialEngine';
import { resolveGeoTimezone } from '../../src/lib/kundli/geoTz';
import { getCanonicalPanchangBundle } from '../../src/lib/panchangFactBundle';
import { calculateKundali } from '../../src/lib/astrologyEngine';
import { calculateVimshottariDasha } from '../../src/lib/dashaEngine';

const location = {
  id: 'new-york',
  name: 'New York',
  lat: 40.7128,
  lng: -74.006,
  tz: -4,
  timezoneId: 'America/New_York',
};

const civil = getCanonicalPanchangBundle('2026-12-18', location);
const boundary = getCanonicalPanchangBundle(new Date('2026-12-18T02:00:00.000Z'), location);
const month = calculateMonthPanchang(2026, 0, location.lat, location.lng, location.timezoneId);
const tomorrow = resolveConversationalDate('tomorrow', { referenceDate: '2026-03-08', location });
const yesterday = resolveConversationalDate('yesterday', { referenceDate: '2026-03-08', location });
const birth = resolveGeoTimezone({
  name: 'Test Native',
  birthDate: '2026-07-01',
  birthTime: '06:30',
  locationName: 'New York',
  coordinates: { latitude: location.lat, longitude: location.lng, provenance: 'GEOCODED' },
}, { locationName: 'New York' });
const ephem = calculateCelestialEphemeris({
  dateUtc: new Date('2026-12-18T05:44:00.000Z'),
  latitude: location.lat,
  longitude: location.lng,
});
const chart = calculateKundali({
  birthDate: '2026-07-01',
  birthTime: '06:30',
  latitude: location.lat,
  longitude: location.lng,
  timezone: location.tz,
  timezoneId: location.timezoneId,
  locationName: location.name,
});
const dasha = calculateVimshottariDasha(
  chart.moon.longitude,
  '2026-07-01',
  new Date('2026-12-18T05:44:00.000Z'),
);

console.log(JSON.stringify({
  schema: 'cosmictantra-civil-time-remediation-v1',
  hostTimeZone: process.env.TZ ?? 'system-default',
  location: { name: location.name, timezoneId: location.timezoneId, legacyOffset: location.tz },
  civilDate: {
    input: '2026-12-18',
    date: civil.date,
    weekday: civil.weekday,
    sampledInstant: civil.dateObj.toISOString(),
    sunrise: civil.sun.sunrise,
  },
  absoluteInstantBoundary: {
    input: '2026-12-18T02:00:00.000Z',
    date: boundary.date,
    weekday: boundary.weekday,
    formattedDate: formatDateISO(boundary.dateObj, location.timezoneId),
  },
  monthly: {
    firstDay: month.days[0].dateString,
    eighthDay: month.days[7].dateString,
    eighthWeekday: month.days[7].dayOfWeek,
    days: month.days.length,
  },
  conversational: {
    tomorrow: { date: tomorrow.resolvedDate, instant: tomorrow.resolvedDateObj.toISOString() },
    yesterday: { date: yesterday.resolvedDate, instant: yesterday.resolvedDateObj.toISOString() },
  },
  birthTimezone: birth.profile.timezone,
  kundli: {
    birthInstant: chart.metadata.birthDate,
    moonLongitude: chart.moon.longitude,
    dashaStartDate: dasha.mahadashas[0].startDate,
    dashaStartFormatted: dasha.mahadashas[0].startFormatted,
  },
  deltaTSeconds: ephem.deltaTSeconds,
  conventionNotice: 'Host-zone remediation only; no ayanamsha, lunar-month, or festival convention was adopted or certified.',
}, null, 2));
