import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { createCheckoutOrderForBooking } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const result = await createCheckoutOrderForBooking({
    seekerAccountId: auth.session.accountId,
    bookingId: context.params.bookingId,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    order: {
      orderId: result.orderId,
      amountPaise: result.amountPaise,
      currency: result.currency,
      keyId: result.keyId,
      mode: result.mode,
      bookingId: result.bookingId,
    },
  });
}
