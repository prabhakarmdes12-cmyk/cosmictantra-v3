import { NextResponse } from 'next/server';
import { getRazorpayV2Secrets, verifyRazorpayWebhookHmac } from '@/server/bookings/razorpayV2';
import { reconcileVerifiedRazorpayPayment } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const secrets = getRazorpayV2Secrets();
  if (!secrets) {
    return NextResponse.json(
      { ok: false, code: 'RAZORPAY_NOT_CONFIGURED', error: 'Webhook verification unavailable.' },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const signatureHeader = req.headers.get('x-razorpay-signature');

  if (!verifyRazorpayWebhookHmac(rawBody, signatureHeader)) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_WEBHOOK_SIGNATURE', error: 'Invalid Razorpay webhook signature.' },
      { status: 401 }
    );
  }

  const payload = JSON.parse(rawBody || '{}') as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
        };
      };
    };
  };

  const event = payload.event ?? 'payment.captured';
  const entity = payload.payload?.payment?.entity;
  const orderId = entity?.order_id;
  const paymentId = entity?.id;

  if (!orderId || !paymentId) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_WEBHOOK_PAYLOAD', error: 'order_id and payment id required.' },
      { status: 400 }
    );
  }

  if (event !== 'payment.captured' && event !== 'order.paid') {
    return NextResponse.json({ ok: true, ignored: true, event });
  }

  const reconciled = await reconcileVerifiedRazorpayPayment({
    providerOrderId: orderId,
    providerPaymentId: paymentId,
    verifiedVia: 'WEBHOOK',
    reportedAmountPaise: typeof entity?.amount === 'number' ? entity.amount : undefined,
    rawPayload: payload,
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
    bookingId: reconciled.booking.id,
    status: reconciled.booking.status,
  });
}
