import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import {
  getPractitionerEarningsSummary,
  requestPractitionerPayout,
  savePractitionerBankKyc,
} from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const res = await getPractitionerEarningsSummary(auth.session.accountId);
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}

export async function PUT(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    bankAccountHolder?: unknown;
    bankIfsc?: unknown;
    accountNumber?: unknown;
    upiId?: unknown;
  } | null;

  if (
    !body ||
    typeof body.bankAccountHolder !== 'string' ||
    typeof body.bankIfsc !== 'string' ||
    typeof body.accountNumber !== 'string'
  ) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'bankAccountHolder, bankIfsc, and accountNumber are required.' },
      { status: 400 }
    );
  }

  const res = await savePractitionerBankKyc({
    accountId: auth.session.accountId,
    bankAccountHolder: body.bankAccountHolder,
    bankIfsc: body.bankIfsc,
    accountNumber: body.accountNumber,
    upiId: typeof body.upiId === 'string' ? body.upiId : null,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as { amountNetInr?: unknown } | null;
  const res = await requestPractitionerPayout({
    accountId: auth.session.accountId,
    amountNetInr: typeof body?.amountNetInr === 'number' ? body.amountNetInr : undefined,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}
