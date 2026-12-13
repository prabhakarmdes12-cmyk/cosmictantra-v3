import { NextResponse } from 'next/server';
import { calculateMonthPanchang } from '@/engines/monthlyPanchangEngine';
import { DEFAULT_CITY, findCityById, searchCities } from '@/lib/cities';
import { resolveDayArtwork } from '@/lib/calendar/festivalArtwork';
import { getFestivalSignificanceHi, getPujaVidhiForFestival } from '@/lib/calendar/vedaGuidance';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const now = new Date();

  const yearRaw = Number(searchParams.get('year') ?? now.getFullYear());
  const monthRaw = Number(searchParams.get('month') ?? now.getMonth() + 1); // 1-12
  const dayRaw = searchParams.get('day') ? Number(searchParams.get('day')) : null;

  const year = Number.isFinite(yearRaw) && yearRaw >= 1900 && yearRaw <= 2100 ? yearRaw : now.getFullYear();
  const month1Based = Number.isFinite(monthRaw) && monthRaw >= 1 && monthRaw <= 12 ? monthRaw : now.getMonth() + 1;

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

  const lat = latParam && Number.isFinite(Number(latParam)) ? Number(latParam) : city.lat;
  const lng = lngParam && Number.isFinite(Number(lngParam)) ? Number(lngParam) : city.lng;
  const tz = tzParam && Number.isFinite(Number(tzParam)) ? Number(tzParam) : city.tz;

  const overview = calculateMonthPanchang(year, month1Based - 1, lat, lng, tz);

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
      : year === now.getFullYear() && month1Based === now.getMonth() + 1
        ? now.getDate()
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
