import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { verifyPujaPayment } from '@/server/partners/repo';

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
      { ok: false, code: 'INVALID_INPUT', error: 'Razorpay verification fields are required.' },
      { status: 400 }
    );
  }

  const res = await verifyPujaPayment({
    seekerAccountId: auth.session.accountId,
    razorpayOrderId: body.razorpayOrderId,
    razorpayPaymentId: body.razorpayPaymentId,
    razorpaySignature: body.razorpaySignature,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, order: res.order, idempotent: res.idempotent });
}
