/**
 * Audit-only host-timezone probe. Run with several TZ values and compare the
 * JSON; this file is not part of the production Panchang pipeline.
 *
 *   TZ=UTC npx tsx qualification/tools/capture-panchang-timezone-probe.ts
 *   TZ=America/New_York npx tsx qualification/tools/capture-panchang-timezone-probe.ts
 *   TZ=Asia/Kolkata npx tsx qualification/tools/capture-panchang-timezone-probe.ts
 */
import { calculatePanchang } from '../../src/lib/panchang.js';
import { getCanonicalPanchangBundle } from '../../src/lib/panchangFactBundle';
import { calculateCelestialEphemeris } from '../../src/lib/jyotish/celestialEngine';
import { historicalOffsetHours } from '../../src/lib/kundli/geoTz';
import { formatDateISO } from '../../src/lib/ai/dateIntelligence';

const instant = new Date('2026-12-18T05:44:00Z');
const location = { lat: 23.7957, lng: 86.4304, tz: 5.5, name: 'Dhanbad' };
const p = calculatePanchang(instant, location);
const bundle = getCanonicalPanchangBundle(instant, location);
const ephem = calculateCelestialEphemeris({
  dateUtc: instant,
  latitude: location.lat,
  longitude: location.lng,
});
const offsetCases = [
  ['America/New_York', '2026-03-08T06:30:00'],
  ['America/New_York', '2026-11-01T01:30:00'],
  ['Europe/London', '2026-03-29T01:30:00'],
  ['Europe/London', '2026-10-25T01:30:00'],
] as const;

const output = {
  host: {
    tz: process.env.TZ ?? '(unset)',
    dateString: instant.toString(),
    iso: instant.toISOString(),
    formatDateISO: formatDateISO(instant),
  },
  instant: {
    p: {
      date: p.date,
      sun: p.sun,
      timings: p.timings,
      tithi: p.tithi,
      nakshatra: p.nakshatra,
      yoga: p.yoga,
      karana: p.karana,
      masa: p.masa,
    },
    bundle: {
      date: bundle.date,
      weekday: bundle.weekday,
      sun: bundle.sun,
      tithi: bundle.tithi,
      nakshatra: bundle.nakshatra,
      timings: bundle.timings,
      masa: bundle.masa,
    },
    ephem: {
      deltaTSeconds: ephem.deltaTSeconds,
      julianDayTT: ephem.julianDayTT,
      solarTimings: ephem.solarTimings,
      sunSidereal: ephem.bodies.Sun.siderealLongitude,
      moonSidereal: ephem.bodies.Moon.siderealLongitude,
    },
  },
  historicalOffsets: offsetCases.map(([timezoneId, localDateTime]) => {
    try {
      return { timezoneId, localDateTime, offsetHours: historicalOffsetHours(timezoneId, localDateTime) };
    } catch (error) {
      return { timezoneId, localDateTime, error: String(error) };
    }
  }),
};

console.log(JSON.stringify(output, null, 2));
