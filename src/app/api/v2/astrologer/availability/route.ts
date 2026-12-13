import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import {
  getPractitionerAvailability,
  updatePractitionerAvailability,
} from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const res = await getPractitionerAvailability(auth.session.accountId);
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}

export async function PUT(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    isAvailableNow?: unknown;
    expressPriceInr?: unknown;
    weeklySlots?: unknown;
  } | null;

  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Invalid availability payload.' },
      { status: 400 }
    );
  }

  const res = await updatePractitionerAvailability({
    accountId: auth.session.accountId,
    isAvailableNow: typeof body.isAvailableNow === 'boolean' ? body.isAvailableNow : undefined,
    expressPriceInr:
      typeof body.expressPriceInr === 'number' ? body.expressPriceInr : undefined,
    weeklySlots: Array.isArray(body.weeklySlots)
      ? (body.weeklySlots as Array<{ dayOfWeek: number; startTimeIst: string; endTimeIst: string }>)
      : undefined,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}
