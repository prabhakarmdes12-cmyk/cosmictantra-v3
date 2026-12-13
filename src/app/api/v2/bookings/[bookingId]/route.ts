import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { cancelBookingBySeeker, getBookingForActor } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const booking = await getBookingForActor({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
  });

  if (!booking) {
    return NextResponse.json(
      { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Not authorized to access this booking.' },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true, booking });
}

export async function DELETE(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const result = await cancelBookingBySeeker({
    bookingId: context.params.bookingId,
    seekerAccountId: auth.session.accountId,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true, booking: result.booking });
}
