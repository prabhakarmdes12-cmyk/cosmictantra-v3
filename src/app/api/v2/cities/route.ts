import { NextResponse } from 'next/server';
import { CITIES, searchCities } from '@/lib/cities';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get('q') ?? '').trim();
  const limitRaw = Number(searchParams.get('limit') ?? 20);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 50) : 20;

  if (!query) {
    const popular = CITIES.filter((c) => c.isPopular);
    const list = popular.length > 0 ? popular.slice(0, limit) : CITIES.slice(0, limit);
    return NextResponse.json({ ok: true, cities: list });
  }

  const hits = searchCities(query).slice(0, limit);
  return NextResponse.json({ ok: true, cities: hits });
}
