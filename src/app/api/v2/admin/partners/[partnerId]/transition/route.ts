import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { transitionPartnerVerificationStatus } from '@/server/partners/repo';
import type { PractitionerVerificationStatus } from '@/server/practitioners/types';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { partnerId: string } }
) {
  const auth = await requireRole(req, ['ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    targetStatus?: unknown;
    reason?: unknown;
  } | null;

  if (!body || typeof body.targetStatus !== 'string') {
    return NextResponse.json({ ok: false, code: 'INVALID_INPUT', error: 'targetStatus required.' }, { status: 400 });
  }

  const res = await transitionPartnerVerificationStatus({
    partnerId: context.params.partnerId,
    actorAccountId: auth.session.accountId,
    targetStatus: body.targetStatus as PractitionerVerificationStatus,
    reason: typeof body.reason === 'string' ? body.reason : undefined,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, partner: res.partner });
}
