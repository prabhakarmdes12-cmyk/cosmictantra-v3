import { NextResponse } from 'next/server';
import { calculateMonthPanchang } from '@/engines/monthlyPanchangEngine';
import { DEFAULT_CITY, findCityById, searchCities } from '@/lib/cities';
import { resolveDayArtwork } from '@/lib/calendar/festivalArtwork';
import { getFestivalSignificanceHi, getPujaVidhiForFestival } from '@/lib/calendar/vedaGuidance';
import { CivilTimeError, getCivilDateParts, isValidCivilTimeZone } from '@/lib/time/civilTime';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const now = new Date();

  const cityId = searchParams.get('cityId');
  const cityName = searchParams.get('city');
  let city = DEFAULT_CITY;
  if (cityId) {
    city = findCityById(cityId);
  } else if (cityName) {
    const hits = searchCities(cityName);
    if (hits[0]) city = hits[0];
  }

  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');
  const tzParam = searchParams.get('tz');
  const timezoneIdParam = searchParams.get('timezoneId')?.trim() || undefined;
  const hasNumericTz = Boolean(tzParam && Number.isFinite(Number(tzParam)));
  const tz = hasNumericTz ? Number(tzParam) : city.tz;
  const zone = timezoneIdParam ?? (hasNumericTz ? undefined : city.timezoneId) ?? tz;
  if (!isValidCivilTimeZone(zone)) {
    return NextResponse.json(
      { ok: false, errorCode: 'CIVIL_TIME_INVALID', message: `Invalid civil-time zone: ${zone}` },
      { status: 422 },
    );
  }

  const nowParts = getCivilDateParts(now, zone);
  const yearRaw = Number(searchParams.get('year') ?? nowParts.year);
  const monthRaw = Number(searchParams.get('month') ?? nowParts.month); // 1-12
  const dayRaw = searchParams.get('day') ? Number(searchParams.get('day')) : null;

  const year = Number.isFinite(yearRaw) && yearRaw >= 1900 && yearRaw <= 2100 ? yearRaw : nowParts.year;
  const month1Based = Number.isFinite(monthRaw) && monthRaw >= 1 && monthRaw <= 12 ? monthRaw : nowParts.month;

  const lat = latParam && Number.isFinite(Number(latParam)) ? Number(latParam) : city.lat;
  const lng = lngParam && Number.isFinite(Number(lngParam)) ? Number(lngParam) : city.lng;
  const calculationZone = zone;

  let overview: ReturnType<typeof calculateMonthPanchang>;
  try {
    overview = calculateMonthPanchang(year, month1Based - 1, lat, lng, calculationZone);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        errorCode: error instanceof CivilTimeError ? error.code : 'PANCHANG_CALCULATION_FAILED',
        message: error instanceof Error ? error.message : 'Unable to compute Panchang.',
      },
      { status: 422 },
    );
  }

  // Attach artwork + authentic Veda guidance per festival day cleanly
  const enrichedDays = overview.days.map((day) => {
    const firstFestival = day.festivals?.[0]?.name ?? null;
    const artwork = resolveDayArtwork(day);
    const pujaVidhi = firstFestival ? getPujaVidhiForFestival(firstFestival) : [];
    const significanceHi = firstFestival ? getFestivalSignificanceHi(firstFestival) : null;
    return {
      ...day,
      artwork,
      pujaVidhi,
      significanceHi,
    };
  });

  const selectedDayNumber =
    dayRaw && Number.isFinite(dayRaw) && dayRaw >= 1 && dayRaw <= enrichedDays.length
      ? dayRaw
      : year === nowParts.year && month1Based === nowParts.month
        ? nowParts.day
        : 1;

  const selectedDay = enrichedDays.find((d) => d.dayNumber === selectedDayNumber) ?? enrichedDays[0];

  return NextResponse.json({
    ok: true,
    city: {
      id: city.id,
      name: city.name,
      state: city.state,
      nameHi: city.nameHi ?? city.name,
      lat,
      lng,
      tz,
      timezoneId: timezoneIdParam ?? (hasNumericTz ? undefined : city.timezoneId),
    },
    year,
    month: month1Based,
    monthName: overview.monthName,
    monthNameHi: overview.monthNameHi,
    firstDayOfWeek: overview.firstDayOfWeek,
    vikramSamvat: overview.vikramSamvat,
    shakaSamvat: overview.shakaSamvat,
    lunarMonth: overview.lunarMonth,
    lunarMonthHi: overview.lunarMonthHi,
    ritu: overview.ritu,
    rituHi: overview.rituHi,
    ayana: overview.ayana,
    ayanaHi: overview.ayanaHi,
    summary: {
      totalDays: enrichedDays.length,
      festivalsCount: overview.festivalsCount,
      powerDaysCount: overview.powerDaysCount,
      cautionDaysCount: overview.cautionDaysCount,
      balancedDaysCount: overview.balancedDaysCount,
    },
    selectedDay,
    days: enrichedDays,
  });
}
