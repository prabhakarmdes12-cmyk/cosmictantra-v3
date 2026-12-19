import { NextResponse } from 'next/server';
import { DEFAULT_CITY, searchCities } from '@/lib/cities';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { computeExecutiveLifeDimensions } from '@/lib/jyotish/executiveLifeGauge';
import { generatePersonalTimeline, type TimelineZoomLevel } from '@/lib/jyotish/timelineEngine';
import { requireSession } from '@/server/auth/rbac';
import { getAccountProfileById } from '@/server/auth/pjosRepo';
import { CivilTimeError } from '@/lib/time/civilTime';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    personId?: string;
    name?: string;
    birthDate?: string;
    birthTime?: string;
    latitude?: number;
    longitude?: number;
    timezone?: number;
    timezoneId?: string;
    locationName?: string;
    zoom?: TimelineZoomLevel;
  } | null;

  if (!body) {
    return NextResponse.json(
      { ok: false, errorCode: 'INVALID_JSON', message: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  let displayName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'Seeker';
  let birthDate = typeof body.birthDate === 'string' ? body.birthDate.trim() : '';
  let birthTime = typeof body.birthTime === 'string' && body.birthTime.trim() ? body.birthTime.trim() : '12:00';
  let latitude = typeof body.latitude === 'number' && Number.isFinite(body.latitude) ? body.latitude : Number.NaN;
  let longitude = typeof body.longitude === 'number' && Number.isFinite(body.longitude) ? body.longitude : Number.NaN;
  const hasExplicitNumericTimezone = typeof body.timezone === 'number' && Number.isFinite(body.timezone);
  let timezone = hasExplicitNumericTimezone ? body.timezone as number : DEFAULT_CITY.tz;
  let timezoneId = typeof body.timezoneId === 'string' && body.timezoneId.trim() ? body.timezoneId.trim() : undefined;
  let locationName = (body.locationName || '').trim();

  if (typeof body.personId === 'string' && body.personId.trim()) {
    const auth = await requireSession(req);
    if (!auth.ok) return auth.response;

    const access = await getAccountProfileById(auth.session.accountId, body.personId.trim());
    if (!access.decision.allowed || !access.profile) {
      return NextResponse.json(
        { ok: false, errorCode: 'FORBIDDEN_OWNERSHIP', message: 'Not authorized to access this profile.' },
        { status: 403 }
      );
    }

    const p = access.profile;
    displayName = p.displayName;
    if (p.birthDate && !birthDate) birthDate = p.birthDate;
    if (p.birthTime && (!body.birthTime || !body.birthTime.trim())) birthTime = p.birthTime;
    if (p.birthPlace && !locationName) locationName = p.birthPlace;
    if (p.birthLat != null && Number.isNaN(latitude)) latitude = p.birthLat;
    if (p.birthLon != null && Number.isNaN(longitude)) longitude = p.birthLon;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return NextResponse.json(
      { ok: false, errorCode: 'INVALID_BIRTH_DATE', message: 'Valid birthDate (YYYY-MM-DD) is required.' },
      { status: 400 }
    );
  }

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    const hits = locationName ? searchCities(locationName) : [];
    const matched = hits[0] ?? DEFAULT_CITY;
    latitude = matched.lat;
    longitude = matched.lng;
    timezone = hasExplicitNumericTimezone ? timezone : matched.tz ?? 5.5;
    timezoneId = timezoneId ?? (hasExplicitNumericTimezone ? undefined : matched.timezoneId);
    locationName = `${matched.name}, ${matched.state}`;
  }

  if (locationName && !hasExplicitNumericTimezone) {
    const matched = searchCities(locationName)[0];
    if (matched) {
      timezoneId = timezoneId ?? matched.timezoneId;
      timezone = matched.tz ?? timezone;
    }
  }

  let snapshot: ReturnType<typeof getCanonicalJyotishSnapshot>;
  try {
    snapshot = getCanonicalJyotishSnapshot({
      birthDate,
      birthTime,
      latitude,
      longitude,
      timezone,
      timezoneId,
      locationName: locationName || 'Varanasi, Uttar Pradesh',
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        errorCode: error instanceof CivilTimeError ? error.code : 'TIMELINE_CALCULATION_FAILED',
        message: error instanceof Error ? error.message : 'Unable to compute timeline.',
      },
      { status: 422 },
    );
  }

  const zoom: TimelineZoomLevel =
    body.zoom === 'LIFE' ||
    body.zoom === '10_YEARS' ||
    body.zoom === 'YEAR' ||
    body.zoom === 'MONTH' ||
    body.zoom === 'WEEK'
      ? body.zoom
      : '10_YEARS';

  const timeline = generatePersonalTimeline(displayName, snapshot, zoom);
  const lifeDimensions = computeExecutiveLifeDimensions(snapshot);

  return NextResponse.json({
    ok: true,
    name: displayName,
    locationName: locationName || 'Varanasi, Uttar Pradesh',
    dasha: snapshot.dasha,
    sadeSati: snapshot.yogasAndDoshas?.sadeSati,
    manglik: snapshot.yogasAndDoshas?.manglik,
    lifeDimensions,
    timeline,
  });
}
