import { NextResponse } from 'next/server';
import { calculateMonthPanchang } from '@/engines/monthlyPanchangEngine';
import { DEFAULT_CITY, searchCities } from '@/lib/cities';
import { getCivilDateParts } from '@/lib/time/civilTime';

export const dynamic = 'force-dynamic';

const RIKTA_TITHIS = new Set([4, 9, 14, 19, 24, 29]);

const EVENT_FAVORABLE_NAKSHATRAS: Record<string, ReadonlySet<string>> = {
  marriage: new Set([
    'Rohini',
    'Mrigashira',
    'Magha',
    'Uttara Phalguni',
    'Hasta',
    'Swati',
    'Anuradha',
    'Mula',
    'Uttara Ashadha',
    'Uttara Bhadrapada',
    'Revati',
  ]),
  'griha-pravesh': new Set([
    'Rohini',
    'Mrigashira',
    'Pushya',
    'Uttara Phalguni',
    'Chitra',
    'Anuradha',
    'Uttara Ashadha',
    'Dhanishta',
    'Uttara Bhadrapada',
    'Revati',
  ]),
  business: new Set([
    'Ashwini',
    'Rohini',
    'Pushya',
    'Uttara Phalguni',
    'Hasta',
    'Chitra',
    'Swati',
    'Anuradha',
    'Shravana',
    'Revati',
  ]),
  vehicle: new Set([
    'Ashwini',
    'Punarvasu',
    'Pushya',
    'Hasta',
    'Swati',
    'Shravana',
    'Dhanishta',
    'Shatabhisha',
    'Revati',
  ]),
  property: new Set([
    'Rohini',
    'Mrigashira',
    'Pushya',
    'Uttara Phalguni',
    'Anuradha',
    'Uttara Ashadha',
    'Uttara Bhadrapada',
    'Revati',
  ]),
  namkaran: new Set([
    'Ashwini',
    'Rohini',
    'Mrigashira',
    'Punarvasu',
    'Pushya',
    'Uttara Phalguni',
    'Hasta',
    'Anuradha',
    'Shravana',
    'Revati',
  ]),
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    eventType?: string;
    year?: number;
    month?: number; // 1-12
    city?: string;
  } | null;

  const eventType = typeof body?.eventType === 'string' && body.eventType in EVENT_FAVORABLE_NAKSHATRAS
    ? body.eventType
    : 'business';

  const now = new Date();
  let city = DEFAULT_CITY;
  if (typeof body?.city === 'string' && body.city.trim()) {
    const hits = searchCities(body.city.trim());
    if (hits[0]) city = hits[0];
  }
  const zone = city.timezoneId ?? city.tz;
  const nowParts = getCivilDateParts(now, zone);
  const year =
    typeof body?.year === 'number' && body.year >= 2020 && body.year <= 2050
      ? body.year
      : nowParts.year;
  const month1Based =
    typeof body?.month === 'number' && body.month >= 1 && body.month <= 12
      ? body.month
      : nowParts.month;

  const overview = calculateMonthPanchang(year, month1Based - 1, city.lat, city.lng, zone);
  const preferredNakshatras = EVENT_FAVORABLE_NAKSHATRAS[eventType];

  const rankedDays = overview.days
    .map((day) => {
      const reasons: string[] = [];
      let score = 50;

      if (day.tithi.isAmavasya) {
        score -= 40;
        reasons.push('Amavasya omitted for new beginnings');
      }
      if (RIKTA_TITHIS.has(day.tithi.index)) {
        score -= 20;
        reasons.push('Rikta Tithi caution');
      } else {
        score += 15;
        reasons.push(`Tithi: ${day.tithi.paksha} ${day.tithi.name}`);
      }

      if (preferredNakshatras.has(day.nakshatra.name)) {
        score += 25;
        reasons.push(`Favorable Nakshatra: ${day.nakshatra.name}`);
      }

      if (day.shubhYogas.length > 0) {
        score += 15;
        reasons.push(day.shubhYogas.map((y) => y.name).join(', '));
      }

      if (day.yoga.quality === 'Auspicious') {
        score += 10;
      } else if (day.yoga.quality === 'Inauspicious') {
        score -= 10;
      }

      if (day.isBhadra) {
        score -= 15;
        reasons.push('Bhadra caution window present');
      }
      if (day.isPanchak && eventType === 'griha-pravesh') {
        score -= 15;
        reasons.push('Panchak consideration');
      }

      const bestWindow = day.timings.abhijitMuhurat
        ? `${day.timings.abhijitMuhurat.start} – ${day.timings.abhijitMuhurat.end} (Abhijit)`
        : `${day.timings.amritKaal.start} – ${day.timings.amritKaal.end} (Amrit Kaal)`;

      return {
        dateString: day.dateString,
        dayName: day.dayName,
        lunarMonth: day.lunarMonth ?? '',
        tithiLabel: `${day.tithi.paksha} ${day.tithi.name}`,
        nakshatraName: day.nakshatra.name,
        yogaName: day.yoga.name,
        bestWindow,
        rahuKaal: `${day.timings.rahuKaal.start} – ${day.timings.rahuKaal.end}`,
        shubhYogas: day.shubhYogas.map((y) => y.name),
        score: Math.max(0, Math.min(100, score)),
        reasons,
      };
    })
    .filter((d) => d.score >= 70)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  return NextResponse.json({
    ok: true,
    eventType,
    city: `${city.name}, ${city.state}`,
    year,
    month: month1Based,
    methodologyNote:
      'Ranked deterministically using Udaya Tithi, Nakshatra suitability, Shubh Yogas, Bhadra/Rikta Tithi filters, and local Sunrise/Abhijit windows (Lahiri Ayanamsha). Personal Tarabala/Chandrabala verification with a scholar is recommended for Vivah & Griha Pravesh.',
    windows: rankedDays,
  });
}
