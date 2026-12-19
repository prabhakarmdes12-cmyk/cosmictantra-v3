import { test, expect } from '@playwright/test';
import { GET as getPanchang } from '../src/app/api/v2/jyotish/panchang/route';
import { POST as postKundli } from '../src/app/api/v2/jyotish/kundli/route';
import { POST as postTimeline } from '../src/app/api/v2/jyotish/timeline/route';
import { POST as postMilan } from '../src/app/api/kundli/milan/route';
import { POST as postPdf } from '../src/app/api/kundli/pdf/route';
import { rawFromDisplay, reportUrlForBirth } from '../src/lib/kundli/downloadPolicy';
import { calculateMonthPanchang } from '../src/engines/monthlyPanchangEngine';
import { processKashiSahayakQuery } from '../src/lib/ai/gateway';
import { runKashiTurn } from '../src/server/kashi/orchestrator';

const NEW_YORK = {
  lat: 40.7128,
  lng: -74.006,
  tz: -4,
  timezoneId: 'America/New_York',
  locationName: 'New York',
};

function jsonRequest(url: string, body: Record<string, unknown>): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function birthInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: 'Test Native',
    birthDate: '2026-07-01',
    birthTime: '06:30',
    latitude: NEW_YORK.lat,
    longitude: NEW_YORK.lng,
    timezone: -5,
    locationName: NEW_YORK.locationName,
    ...overrides,
  };
}

test.describe('civil-time API propagation', () => {
  test('Panchang uses explicit IANA zone, preserves numeric-only requests, and rejects invalid zones', async () => {
    const base = 'http://local/api/v2/jyotish/panchang?city=New+York&year=2026&month=7&day=1&lat=40.7128&lng=-74.006&tz=-5';
    const ianaResponse = await getPanchang(new Request(`${base}&timezoneId=America%2FNew_York`));
    const iana = await ianaResponse.json();
    expect(ianaResponse.status).toBe(200);
    expect(iana.city).toMatchObject({ name: 'New York', timezoneId: 'America/New_York' });
    expect(iana.selectedDay.tithiEndTime).toBe(
      calculateMonthPanchang(2026, 6, NEW_YORK.lat, NEW_YORK.lng, 'America/New_York').days[0].tithiEndTime,
    );

    const numericResponse = await getPanchang(new Request(base));
    const numeric = await numericResponse.json();
    expect(numericResponse.status).toBe(200);
    expect(numeric.city.timezoneId).toBeUndefined();
    expect(numeric.selectedDay.tithiEndTime).toBe(
      calculateMonthPanchang(2026, 6, NEW_YORK.lat, NEW_YORK.lng, -5).days[0].tithiEndTime,
    );

    const invalidResponse = await getPanchang(new Request(`${base}&timezoneId=Not%2FA_Zone`));
    expect(invalidResponse.status).toBe(422);
    expect((await invalidResponse.json()).errorCode).toBe('CIVIL_TIME_INVALID');
  });

  test('Kundli and timeline retain IANA input while numeric-only Kundli remains fixed-offset', async () => {
    const ianaResponse = await postKundli(jsonRequest('http://local/api/v2/jyotish/kundli', birthInput({ timezoneId: NEW_YORK.timezoneId })));
    const iana = await ianaResponse.json();
    expect(ianaResponse.status).toBe(200);
    expect(iana.input.timezoneId).toBe(NEW_YORK.timezoneId);
    expect(iana.snapshot.context.timezoneId).toBe(NEW_YORK.timezoneId);
    expect(iana.snapshot.meta.julianDay).toBeCloseTo(2461222.938372188, 8);

    const numericResponse = await postKundli(jsonRequest('http://local/api/v2/jyotish/kundli', birthInput()));
    const numeric = await numericResponse.json();
    expect(numericResponse.status).toBe(200);
    expect(numeric.input.timezoneId).toBeUndefined();
    expect(numeric.snapshot.meta.julianDay).toBeCloseTo(2461222.980038855, 8);

    const timelineResponse = await postTimeline(jsonRequest('http://local/api/v2/jyotish/timeline', birthInput({ timezoneId: NEW_YORK.timezoneId })));
    expect(timelineResponse.status).toBe(200);
    expect((await timelineResponse.json()).dasha).toBeTruthy();

    const invalidResponse = await postTimeline(jsonRequest('http://local/api/v2/jyotish/timeline', birthInput({ timezoneId: 'Not/A_Zone' })));
    expect(invalidResponse.status).toBe(422);
    expect((await invalidResponse.json()).errorCode).toBe('CIVIL_TIME_INVALID');
  });

  test('Guru conversational context keeps the selected zone and city label', async () => {
    const response = await processKashiSahayakQuery('tomorrow', [], {
      city: 'New York',
      panchangContext: {
        referenceDate: '2026-03-08',
        location: {
          id: 'new-york',
          name: 'New York',
          lat: NEW_YORK.lat,
          lng: NEW_YORK.lng,
          tz: NEW_YORK.tz,
          timezoneId: NEW_YORK.timezoneId,
        },
      },
    });
    expect(response.panchangContext?.referenceDate).toBe('2026-03-09');
    expect(response.panchangContext?.location.timezoneId).toBe(NEW_YORK.timezoneId);
    expect(response.text).toContain('New York');
    expect(response.text).not.toContain('Dhanbad');
  });

  test('Kashi handoff uses the same explicit location as the conversational context', async () => {
    const result = await runKashiTurn({
      message: 'I need a human consultation',
      city: 'Varanasi',
      lang: 'en',
      panchangContext: {
        referenceDate: '2026-03-08',
        location: {
          id: 'new-york',
          name: NEW_YORK.locationName,
          lat: NEW_YORK.lat,
          lng: NEW_YORK.lng,
          tz: NEW_YORK.tz,
          timezoneId: NEW_YORK.timezoneId,
        },
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const packet = JSON.stringify(result.conciergePacketPreview);
    expect(packet).toContain('New York');
    expect(packet).not.toContain('Varanasi');
  });

  test('Kundli downloads preserve the declared zone in policy payloads and the PDF API', async () => {
    const display = {
      name: 'Test Native',
      birthDate: '2026-07-01',
      birthTime: '06:30',
      latitude: NEW_YORK.lat,
      longitude: NEW_YORK.lng,
      timezone: -5,
      timezoneId: NEW_YORK.timezoneId,
      locationName: NEW_YORK.locationName,
    };
    const raw = rawFromDisplay(display, 'MANUAL');
    expect(raw).toMatchObject({ timezoneId: NEW_YORK.timezoneId, utcOffsetHours: -5 });
    const shareUrl = new URL(reportUrlForBirth(display), 'http://local');
    expect(shareUrl.searchParams.get('timezoneId')).toBe(NEW_YORK.timezoneId);

    const validResponse = await postPdf(jsonRequest('http://local/api/kundli/pdf', {
      inspect: true,
      birth: raw,
    }));
    expect(validResponse.status).toBe(200);
    expect((await validResponse.json()).ok).toBe(true);

    const invalidResponse = await postPdf(jsonRequest('http://local/api/kundli/pdf', {
      inspect: true,
      birth: { ...raw, timezoneId: 'Not/A_Zone' },
    }));
    expect(invalidResponse.status).toBe(422);
    expect((await invalidResponse.json()).errorCode).toBe('KUNDLI_TIMEZONE_INVALID');
  });

  test('Milan accepts a declared zone and fails closed for an invalid one', async () => {
    const body = {
      inspect: true,
      brideBirth: birthInput({ name: 'Bride', timezoneId: NEW_YORK.timezoneId }),
      groomBirth: birthInput({ name: 'Groom', birthDate: '2026-07-02', timezoneId: NEW_YORK.timezoneId }),
    };
    const validResponse = await postMilan(jsonRequest('http://local/api/kundli/milan', body));
    expect(validResponse.status).toBe(200);
    expect((await validResponse.json()).ok).toBe(true);

    const invalidResponse = await postMilan(jsonRequest('http://local/api/kundli/milan', {
      ...body,
      brideBirth: birthInput({ name: 'Bride', timezoneId: 'Not/A_Zone' }),
    }));
    expect(invalidResponse.status).toBe(422);
    expect((await invalidResponse.json()).errorCode).toBe('CIVIL_TIME_INVALID');
  });
});
