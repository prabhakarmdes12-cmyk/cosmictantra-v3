import { NextResponse } from 'next/server';
import { calculateMonthPanchang } from '@/engines/monthlyPanchangEngine';
import { DEFAULT_CITY, searchCities } from '@/lib/cities';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { computeExecutiveLifeDimensions } from '@/lib/jyotish/executiveLifeGauge';
import { getServerSession } from '@/server/auth/rbac';
import { getAccountProfileById, listAccountProfiles, type ProfileRecord } from '@/server/auth/pjosRepo';
import { listApprovedAstrologersFiltered, listBookingsForSeeker } from '@/server/bookings/repo';
import { getCivilDateParts } from '@/lib/time/civilTime';

export const dynamic = 'force-dynamic';

function buildProfileSummary(profile: ProfileRecord) {
  const missingFields: string[] = [];
  if (!profile.birthDate) missingFields.push('birthDate');
  if (!profile.birthTime) missingFields.push('birthTime');
  if (!profile.birthPlace) missingFields.push('birthPlace');

  if (missingFields.length > 0) {
    return {
      profile,
      missingFields,
      snapshot: null,
    };
  }

  let lat = profile.birthLat ?? DEFAULT_CITY.lat;
  let lon = profile.birthLon ?? DEFAULT_CITY.lng;
  let tz = DEFAULT_CITY.tz ?? 5.5;
  let timezoneId: string | undefined;
  const hits = searchCities(profile.birthPlace || '');
  if (hits[0]) {
    timezoneId = hits[0].timezoneId;
    tz = hits[0].tz ?? tz;
    if (profile.birthLat == null || profile.birthLon == null) {
      lat = hits[0].lat;
      lon = hits[0].lng;
    }
  }

  const snap = getCanonicalJyotishSnapshot({
    birthDate: profile.birthDate!,
    birthTime: profile.birthTime!,
    latitude: lat,
    longitude: lon,
    timezone: tz,
    timezoneId,
    locationName: profile.birthPlace!,
  });

  const moon =
    (snap.planetsArray ?? []).find((p: any) => p.name === 'Moon') ??
    snap.planets?.Moon ??
    snap.planets?.moon ??
    null;

  const d1Houses = (snap.vargas?.shodashavarga?.['1']?.houses ?? []).map((h: any) => ({
    houseNumber: h.houseNumber,
    rashiId: h.rashiId,
    rashiName: h.rashiName,
    planets: h.planetsInHouse ?? [],
  }));

  const lifeDimensions = computeExecutiveLifeDimensions(snap).slice(0, 5).map((d) => ({
    id: d.id,
    title: d.titleEn,
    score: d.score,
    level: d.levelEn,
  }));

  return {
    profile,
    missingFields: [],
    snapshot: {
      lagna: `${snap.lagna.rashiName} (${snap.lagna.rashiEn})`,
      moonSign: moon ? `${moon.rashiName} (${moon.rashiEn})` : '—',
      nakshatra:
        typeof moon?.nakshatra === 'string'
          ? `${moon.nakshatra}${moon?.pada ? ` (Pada ${moon.pada})` : ''}`
          : `${snap.birthPanchang?.nakshatra?.name ?? '—'}`,
      currentMahadasha: snap.dasha.currentMahadasha,
      currentAntardasha: snap.dasha.currentAntardasha,
      currentPeriodString: snap.dasha.currentPeriodString,
      currentDateRange: snap.dasha.currentDateRange,
      d1Houses,
      lifeDimensions,
    },
  };
}

export async function GET(req: Request) {
  const session = await getServerSession(req);
  const { searchParams } = new URL(req.url);
  const requestedPersonId = searchParams.get('personId')?.trim() || '';
  const requestedCity = searchParams.get('city')?.trim() || '';

  let city = DEFAULT_CITY;
  if (requestedCity) {
    const hits = searchCities(requestedCity);
    if (hits[0]) city = hits[0];
  }

  const now = new Date();
  const zone = city.timezoneId ?? city.tz;
  const nowParts = getCivilDateParts(now, zone);
  const monthOverview = calculateMonthPanchang(
    nowParts.year,
    nowParts.month - 1,
    city.lat,
    city.lng,
    zone
  );
  const todayPanchang =
    monthOverview.days.find((d) => d.dayNumber === nowParts.day) ?? monthOverview.days[0];

  const featuredAstrologers = (await listApprovedAstrologersFiltered()).slice(0, 3);

  if (!session) {
    return NextResponse.json({
      ok: true,
      authenticated: false,
      user: null,
      city: `${city.name}, ${city.state}`,
      todayPanchang,
      profiles: [],
      activeProfileSummary: null,
      upcomingBooking: null,
      bookingsCount: 0,
      featuredAstrologers,
    });
  }

  const profiles = await listAccountProfiles(session.accountId);
  let activeProfile: ProfileRecord | null = profiles[0] ?? null;

  if (requestedPersonId) {
    const access = await getAccountProfileById(session.accountId, requestedPersonId);
    if (!access.decision.allowed || !access.profile) {
      return NextResponse.json(
        { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Not authorized for requested profile.' },
        { status: 403 }
      );
    }
    activeProfile = access.profile;
  }

  const activeProfileSummary = activeProfile ? buildProfileSummary(activeProfile) : null;
  const bookings = await listBookingsForSeeker(session.accountId);
  const upcomingBooking =
    bookings.find(
      (b) =>
        b.status === 'PAYMENT_VERIFIED' ||
        b.status === 'IN_CONSULTATION' ||
        b.status === 'PAYMENT_PENDING'
    ) ?? null;

  return NextResponse.json({
    ok: true,
    authenticated: true,
    user: {
      displayName: session.displayName,
      phone: session.phone,
      activeRole: session.activeRole,
    },
    city: `${city.name}, ${city.state}`,
    todayPanchang,
    profiles,
    activeProfileSummary,
    upcomingBooking: upcomingBooking
      ? {
          id: upcomingBooking.id,
          practitionerDisplayName: upcomingBooking.practitionerDisplayName,
          channel: upcomingBooking.channel,
          status: upcomingBooking.status,
          scheduledStartAt: upcomingBooking.scheduledStartAt.toISOString(),
        }
      : null,
    bookingsCount: bookings.length,
    featuredAstrologers,
  });
}
