/** Audit-only consumer/calendar/location probe; no production edits. */
import { calculateMonthPanchang } from '../../src/engines/monthlyPanchangEngine';
import { getScholarPanchang } from '../../src/lib/calendar/scholarPanchang';
import { getUpcomingFestivalDays } from '../../src/lib/calendar/upcomingFestivals';
import { getWorldCalendarReadings } from '../../src/lib/calendar/worldCalendarEngine';
import { resolveGeoTimezone, resolveTimezoneId, historicalOffsetHours } from '../../src/lib/kundli/geoTz';
import { determineDst } from '../../src/lib/kundli/dst';
import { CITIES } from '../../src/lib/cities';
import { executeVedicTool } from '../../src/lib/ai/tools/executor';

const location = { name: 'Dhanbad, JH', lat: 23.7957, lng: 86.4304, tz: 5.5 };
const localNoon = new Date(2026, 11, 18, 12, 0, 0);
const offsetCases = [
  ['America/New_York', '2026-03-08T06:30:00'],
  ['America/New_York', '2026-11-01T01:30:00'],
  ['Europe/London', '2026-03-29T01:30:00'],
  ['Europe/London', '2026-10-25T01:30:00'],
] as const;

function safe<T>(fn: () => T): T | { auditError: string } {
  try {
    return fn();
  } catch (error) {
    return { auditError: error instanceof Error ? error.message : String(error) };
  }
}

async function main(): Promise<void> {
  const month = safe(() => calculateMonthPanchang(2026, 11, location.lat, location.lng, location.tz));
  const monthDay = month && 'days' in month ? month.days.find((day) => day.dateString === '2026-12-18') : undefined;
  const scholar = safe(() => {
    const value = getScholarPanchang(localNoon, location);
    return {
      input: localNoon.toISOString(),
      bundleDate: value.bundle.date,
      bundleWeekday: value.bundle.weekday,
      tithiWindows: value.tithiWindows,
      nakshatraWindows: value.nakshatraWindows,
      choghadiya: value.choghadiya.map((slot) => ({ name: slot.name, start: slot.start, end: slot.end })),
      hora: value.hora.slice(0, 2),
      ayanamsha: value.ayanamsha,
    };
  });
  const festivals = safe(() => getUpcomingFestivalDays(localNoon, location, { months: 1, max: 5 }).map((event) => ({
    dateString: event.dateString,
    names: event.names,
    daysAway: event.daysAway,
    sunrise: event.day.timings.sunrise,
    sunset: event.day.timings.sunset,
  })));
  const upcomingFourMonths = safe(() => getUpcomingFestivalDays(localNoon, location, { months: 4, max: 12 }).map((event) => ({
    dateString: event.dateString,
    names: event.names,
    daysAway: event.daysAway,
  })));
  const monthFestivalDays = month && 'days' in month ? month.days.filter((day) => day.festivals.length > 0).map((day) => ({
    dateString: day.dateString,
    festivals: day.festivals.map((festival) => festival.name),
  })) : month;
  const calendar = safe(() => getWorldCalendarReadings(localNoon, location));
  const foreignCities = ['London', 'New York', 'San Francisco', 'Dubai', 'Singapore', 'Toronto', 'Sydney'];
  const locations = foreignCities.map((name) => {
    const city = CITIES.find((candidate) => candidate.name === name)!;
    const coords = { latitude: city.lat, longitude: city.lng, provenance: 'GEOCODED' as const };
    const resolution = resolveTimezoneId({}, coords, city.name);
    const winter = safe(() => resolveGeoTimezone({
      name: 'audit', birthDate: '2026-01-15', birthTime: '12:00:00', locationName: city.name, coordinates: coords,
    }, {} as any));
    const summer = safe(() => resolveGeoTimezone({
      name: 'audit', birthDate: '2026-07-15', birthTime: '12:00:00', locationName: city.name, coordinates: coords,
    }, {} as any));
    return {
      name,
      tableOffset: city.tz,
      resolution,
      winter: winter && 'profile' in winter ? { timezoneId: winter.profile.timezone.timezoneId, offset: winter.profile.timezone.utcOffsetAtBirth, utc: winter.profile.timezone.utcDateTime, provenance: winter.profile.timezone.offsetProvenance } : winter,
      summer: summer && 'profile' in summer ? { timezoneId: summer.profile.timezone.timezoneId, offset: summer.profile.timezone.utcOffsetAtBirth, utc: summer.profile.timezone.utcDateTime, provenance: summer.profile.timezone.offsetProvenance } : summer,
    };
  });
  const dstCases = [
    ['America/New_York', '2026-07-01T16:00:00Z', -4],
    ['America/New_York', '2026-01-01T17:00:00Z', -5],
    ['Europe/London', '2026-07-01T11:00:00Z', 1],
    ['Europe/London', '2026-01-01T12:00:00Z', 0],
    ['Australia/Sydney', '2026-01-01T01:00:00Z', 11],
    ['Australia/Sydney', '2026-07-01T02:00:00Z', 10],
  ] as const;
  const dst = dstCases.map(([timezoneId, utc, offset]) => ({ timezoneId, utc, offset, result: determineDst(timezoneId, utc, offset) }));
  const output = {
    probe: 'consumer-calendar-location-audit',
    hostTZ: process.env.TZ ?? '(unset)',
    localNoon: { iso: localNoon.toISOString(), string: localNoon.toString() },
    month: month && 'days' in month ? {
      year: month.year,
      month: month.month,
      daysInMonth: month.daysInMonth,
      firstDayOfWeek: month.firstDayOfWeek,
      day18: monthDay,
    } : month,
    scholar,
    festivals,
    upcomingFourMonths,
    monthFestivalDays,
    calendar,
    locations,
    historicalOffsets: offsetCases.map(([timezoneId, localDateTime]) => ({ timezoneId, localDateTime, result: safe(() => historicalOffsetHours(timezoneId, localDateTime)) })),
    dst,
    hardcodedMuhuratTool: await executeVedicTool('get_muhurat', { eventType: 'marriage' }),
  };
  console.log(JSON.stringify(output, null, 2));
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
