import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { verifyRazorpayPaymentHmac } from '@/server/bookings/razorpayV2';
import { reconcileVerifiedRazorpayPayment } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    razorpayOrderId?: unknown;
    razorpayPaymentId?: unknown;
    razorpaySignature?: unknown;
  } | null;

  if (
    !body ||
    typeof body.razorpayOrderId !== 'string' ||
    typeof body.razorpayPaymentId !== 'string' ||
    typeof body.razorpaySignature !== 'string'
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_INPUT',
        error: 'razorpayOrderId, razorpayPaymentId, and razorpaySignature are required.',
      },
      { status: 400 }
    );
  }

  // BR04: Never mark payment successful based solely on browser callback — verify HMAC server-side
  const valid = verifyRazorpayPaymentHmac({
    orderId: body.razorpayOrderId,
    paymentId: body.razorpayPaymentId,
    signature: body.razorpaySignature,
  });

  if (!valid) {
    return NextResponse.json(
      {
        ok: false,
        code: 'PAYMENT_SIGNATURE_INVALID',
        error: 'Payment cryptographic signature verification failed.',
      },
      { status: 401 }
    );
  }

  const reconciled = await reconcileVerifiedRazorpayPayment({
    providerOrderId: body.razorpayOrderId,
    providerPaymentId: body.razorpayPaymentId,
    verifiedVia: 'CLIENT_VERIFY',
    expectedAccountId: auth.session.accountId,
  });

  if (!reconciled.ok) {
    return NextResponse.json(
      { ok: false, code: reconciled.code, error: reconciled.error },
      { status: reconciled.status }
    );
  }

  return NextResponse.json({
    ok: true,
    idempotent: reconciled.idempotent,
    booking: reconciled.booking,
  });
}
