import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { transitionSessionByAstrologer } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    nextStatus?: unknown;
    practitionerNotes?: unknown;
  } | null;

  if (
    !body ||
    (body.nextStatus !== 'IN_CONSULTATION' && body.nextStatus !== 'COMPLETED')
  ) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'nextStatus must be IN_CONSULTATION or COMPLETED.' },
      { status: 400 }
    );
  }

  const result = await transitionSessionByAstrologer({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    nextStatus: body.nextStatus,
    practitionerNotes:
      typeof body.practitionerNotes === 'string' ? body.practitionerNotes : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true, booking: result.booking });
}
