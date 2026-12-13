import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { transitionVerificationStatus } from '@/server/practitioners/repo';
import {
  VERIFICATION_STATUSES,
  type PractitionerVerificationStatus,
} from '@/server/practitioners/types';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { consultantId: string } }
) {
  const auth = await requireRole(req, ['ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    targetStatus?: unknown;
    reason?: unknown;
  } | null;

  if (
    !body ||
    typeof body.targetStatus !== 'string' ||
    !VERIFICATION_STATUSES.includes(body.targetStatus as PractitionerVerificationStatus)
  ) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Valid targetStatus is required.' },
      { status: 400 }
    );
  }

  const result = await transitionVerificationStatus({
    consultantId: context.params.consultantId,
    actorAccountId: auth.session.accountId,
    targetStatus: body.targetStatus as PractitionerVerificationStatus,
    reason: typeof body.reason === 'string' ? body.reason : undefined,
  });

  if (!result.ok) {
    const status = result.code === 'NOT_FOUND' ? 404 : 400;
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status }
    );
  }

  return NextResponse.json({ ok: true, consultant: result.consultant });
}
