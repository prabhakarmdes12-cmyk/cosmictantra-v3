import { test, expect } from '@playwright/test';
import {
  CivilTimeError,
  civilDateTimeToUtc,
  civilDateInputToUtc,
  civilHourToUtc,
  formatCivilDate,
} from '../src/lib/time/civilTime';
import { lookupCity, resolveGeoTimezone } from '../src/lib/kundli/geoTz';
import { searchLocalIndex } from '../src/lib/location';
import { getCanonicalPanchangBundle, resolveLocation, LocationResolutionError } from '../src/lib/panchangFactBundle';
import { calculateMonthPanchang } from '../src/engines/monthlyPanchangEngine';
import { resolveConversationalDate, formatDateISO } from '../src/lib/ai/dateIntelligence';
import { calculateCelestialEphemeris } from '../src/lib/jyotish/celestialEngine';
import { buildChoghadiya } from '../src/lib/calendar/scholarPanchang';
import { calculateKundali } from '../src/lib/astrologyEngine';
import { calculateVimshottariDasha } from '../src/lib/dashaEngine';

const NEW_YORK = {
  id: 'new-york',
  name: 'New York',
  lat: 40.7128,
  lng: -74.006,
  tz: -4,
  timezoneId: 'America/New_York',
};

function birthInput(birthDate: string) {
  return {
    name: 'Test Native',
    birthDate,
    birthTime: '06:30',
    locationName: 'New York',
    coordinates: {
      latitude: NEW_YORK.lat,
      longitude: NEW_YORK.lng,
      provenance: 'GEOCODED' as const,
    },
  };
}

test.describe('independent civil-time and location qualification', () => {
  test('IANA wall times use historical offsets and fail closed at DST gaps/overlaps', () => {
    expect(civilDateTimeToUtc('2026-07-01T06:30:00', 'America/New_York').toISOString())
      .toBe('2026-07-01T10:30:00.000Z');
    expect(civilDateTimeToUtc('2026-01-01T06:30:00', 'America/New_York').toISOString())
      .toBe('2026-01-01T11:30:00.000Z');
    for (const [value, code] of [
      ['2026-03-08T02:30:00', 'CIVIL_TIME_NONEXISTENT'],
      ['2026-11-01T01:30:00', 'CIVIL_TIME_AMBIGUOUS'],
    ] as const) {
      try {
        civilDateTimeToUtc(value, 'America/New_York');
        throw new Error(`expected ${code}`);
      } catch (error) {
        expect(error).toBeInstanceOf(CivilTimeError);
        expect((error as CivilTimeError).code).toBe(code);
      }
    }
    expect(() => civilDateTimeToUtc('2026-02-30T12:00:00', 'UTC'))
      .toThrowError(CivilTimeError);
    expect(() => civilDateInputToUtc('2026-02-30T05:00:00Z', 'UTC'))
      .toThrowError(CivilTimeError);
  });

  test('city timezone resolution is independent of the host zone and preserves DST', () => {
    const summer = resolveGeoTimezone(birthInput('2026-07-01'), { locationName: 'New York' });
    const winter = resolveGeoTimezone(birthInput('2026-01-01'), { locationName: 'New York' });
    expect(summer.profile.timezone).toMatchObject({
      timezoneId: 'America/New_York',
      utcOffsetAtBirth: -4,
      offsetProvenance: 'IANA_HISTORICAL',
      utcDateTime: '2026-07-01T10:30:00.000Z',
    });
    expect(winter.profile.timezone).toMatchObject({
      timezoneId: 'America/New_York',
      utcOffsetAtBirth: -5,
      utcDateTime: '2026-01-01T11:30:00.000Z',
    });
  });

  test('location lookup preserves IANA zones and rejects unknown places instead of borrowing coordinates', () => {
    expect(resolveLocation('New York')).toMatchObject({
      name: 'New York',
      timezoneId: 'America/New_York',
      lat: NEW_YORK.lat,
      lng: NEW_YORK.lng,
    });
    expect(resolveLocation({ name: 'New York' })).toMatchObject({ timezoneId: 'America/New_York' });
    for (const [name, expected] of [
      ['Varanasi', 'Varanasi'],
      ['Varanasi, UP', 'Varanasi'],
      ['Varanasi, Uttar Pradesh', 'Varanasi'],
      ['Kashi', 'Varanasi'],
      ['Benares', 'Varanasi'],
      ['Banaras', 'Varanasi'],
      ['Patna, BR', 'Patna'],
    ] as const) {
      expect(resolveLocation(name).name).toContain(expected);
      expect(lookupCity(name)?.name).toBe(expected);
      expect(searchLocalIndex(name)[0]?.cityName).toBe(expected);
    }
    expect(resolveLocation('Ara').name).toBe('Ara');
    expect(() => resolveLocation('not-a-real-city')).toThrowError(LocationResolutionError);
  });

  test('bundle date-only input and absolute instants have distinct, explicit semantics', () => {
    const civil = getCanonicalPanchangBundle('2026-12-18', NEW_YORK);
    expect(civil.date).toBe('2026-12-18');
    expect(civil.weekday).toBe(5);
    expect(civil.dateObj.toISOString()).toBe('2026-12-18T17:00:00.000Z');

    const instant = getCanonicalPanchangBundle(new Date('2026-12-18T02:00:00.000Z'), NEW_YORK);
    expect(instant.date).toBe('2026-12-17');
    expect(instant.weekday).toBe(4);
    expect(instant.dateObj.toISOString()).toBe('2026-12-18T02:00:00.000Z');
    expect(formatDateISO(instant.dateObj, NEW_YORK.timezoneId)).toBe('2026-12-17');

    const dstCivil = getCanonicalPanchangBundle('2026-03-08', NEW_YORK);
    expect(dstCivil.dateObj.toISOString()).toBe('2026-03-08T16:00:00.000Z');
    expect(dstCivil.tithi.transition?.endsAtDate).toBeInstanceOf(Date);
    expect(dstCivil.nakshatra.transition?.endsAtDate).toBeInstanceOf(Date);
    expect(dstCivil.tithi.transition!.endsAtDate!.getTime())
      .toBeGreaterThanOrEqual(dstCivil.dateObj.getTime());
    expect(dstCivil.nakshatra.transition!.endsAtDate!.getTime())
      .toBeGreaterThanOrEqual(dstCivil.dateObj.getTime());
  });

  test('monthly civil dates and weekdays do not depend on the host zone', () => {
    const iana = calculateMonthPanchang(2026, 0, NEW_YORK.lat, NEW_YORK.lng, 'America/New_York');
    const fixed = calculateMonthPanchang(2026, 0, NEW_YORK.lat, NEW_YORK.lng, -5);
    expect(iana.days).toEqual(fixed.days);
    expect(iana.days[7]).toMatchObject({ dateString: '2026-01-08', dayOfWeek: 4 });
  });

  test('conversational day addition crosses DST without fixed-24-hour drift', () => {
    const context = { referenceDate: '2026-03-08', location: NEW_YORK };
    const tomorrow = resolveConversationalDate('tomorrow', context);
    const yesterday = resolveConversationalDate('yesterday', context);
    expect(tomorrow.resolvedDate).toBe('2026-03-09');
    expect(tomorrow.resolvedDateObj.toISOString()).toBe('2026-03-09T16:00:00.000Z');
    expect(yesterday.resolvedDate).toBe('2026-03-07');
    expect(yesterday.resolvedDateObj.toISOString()).toBe('2026-03-07T17:00:00.000Z');
  });

  test('Kundli instants and dasha labels do not fall back to the host zone', () => {
    const chart = calculateKundali({
      birthDate: '2026-07-01',
      birthTime: '06:30',
      latitude: NEW_YORK.lat,
      longitude: NEW_YORK.lng,
      timezone: NEW_YORK.tz,
      timezoneId: NEW_YORK.timezoneId,
      locationName: NEW_YORK.name,
    });
    expect(chart.metadata.birthDate).toBe('2026-07-01T10:30:00.000Z');

    const dasha = calculateVimshottariDasha(
      chart.moon.longitude,
      '2026-07-01',
      new Date('2026-12-18T05:44:00.000Z'),
    );
    expect(dasha.mahadashas[0].startDate).toBe('2026-07-01');
    expect(dasha.mahadashas[0].startFormatted).toBe('Jul 2026');
    expect(dasha.mahadashas[0].antardashas[0].startFormatted).toBe('Jul 2026');
  });

  test('Delta-T metadata remains in seconds and solar labels use the location zone', () => {
    const ephem = calculateCelestialEphemeris({
      dateUtc: new Date('2026-12-18T05:44:00.000Z'),
      latitude: NEW_YORK.lat,
      longitude: NEW_YORK.lng,
    });
    expect(ephem.deltaTSeconds).toBeGreaterThan(60);
    expect(ephem.deltaTSeconds).toBeLessThan(100);

    const sunrise = civilHourToUtc(2026, 0, 15, 6, 'America/New_York');
    const sunset = civilHourToUtc(2026, 0, 15, 18, 'America/New_York');
    const slots = buildChoghadiya(sunrise, sunset, 4, 'America/New_York');
    expect(slots[0].start).toBe('06:00 AM');
    expect(slots[slots.length - 1]?.end).toBe('06:00 PM');
    expect(formatCivilDate(sunrise, 'America/New_York')).toBe('2026-01-15');
  });
});
