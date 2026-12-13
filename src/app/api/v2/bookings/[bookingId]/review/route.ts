import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { submitVerifiedConsultationReview } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    rating?: unknown;
    comment?: unknown;
  } | null;

  if (!body || typeof body.rating !== 'number') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'rating (1-5) is required.' },
      { status: 400 }
    );
  }

  const res = await submitVerifiedConsultationReview({
    bookingId: context.params.bookingId,
    seekerAccountId: auth.session.accountId,
    seekerDisplayName: auth.session.displayName,
    rating: body.rating,
    comment: typeof body.comment === 'string' ? body.comment : null,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res, { status: 201 });
}
