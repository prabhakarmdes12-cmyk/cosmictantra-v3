import { NextResponse } from 'next/server';
import { listApprovedAstrologersFiltered } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? undefined;
  const language = searchParams.get('language') ?? undefined;
  const expertise = searchParams.get('expertise') ?? undefined;
  const maxPriceRaw = searchParams.get('maxPrice');
  const maxPrice =
    maxPriceRaw && Number.isFinite(Number(maxPriceRaw)) ? Number(maxPriceRaw) : undefined;
  const availableNow = searchParams.get('availableNow') === 'true';

  const astrologers = await listApprovedAstrologersFiltered({
    q,
    language,
    expertise,
    maxPrice,
    availableNow,
  });

  return NextResponse.json({
    ok: true,
    astrologers,
  });
}
