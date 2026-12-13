import { NextResponse } from 'next/server';
import { getServerSession } from '@/server/auth/rbac';
import { createKashiConciergeFallback } from '@/server/kashi/orchestrator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await getServerSession(req);
  const body = (await req.json().catch(() => null)) as {
    name?: unknown;
    phone?: unknown;
    question?: unknown;
    birthDate?: unknown;
    birthTime?: unknown;
    birthCity?: unknown;
    lagna?: unknown;
    nakshatra?: unknown;
    dasha?: unknown;
  } | null;

  const phone =
    typeof body?.phone === 'string' && body.phone.trim()
      ? body.phone.trim()
      : session?.phone ?? '';
  const question = typeof body?.question === 'string' ? body.question.trim() : '';

  if (!phone || !question) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Phone number and question are required for concierge handover.' },
      { status: 400 }
    );
  }

  const result = await createKashiConciergeFallback({
    name:
      typeof body?.name === 'string' && body.name.trim()
        ? body.name.trim()
        : session?.displayName ?? undefined,
    phone,
    question,
    birthDate: typeof body?.birthDate === 'string' ? body.birthDate : undefined,
    birthTime: typeof body?.birthTime === 'string' ? body.birthTime : undefined,
    birthCity: typeof body?.birthCity === 'string' ? body.birthCity : undefined,
    lagna: typeof body?.lagna === 'string' ? body.lagna : undefined,
    nakshatra: typeof body?.nakshatra === 'string' ? body.nakshatra : undefined,
    dasha: typeof body?.dasha === 'string' ? body.dasha : undefined,
  });

  return NextResponse.json({
    ok: true,
    ...result,
  });
}
