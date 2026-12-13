import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { upsertConsultationDeliverable } from '@/server/delivery/repo';

export const dynamic = 'force-dynamic';

export async function PUT(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    summary?: unknown;
    recommendations?: unknown;
    remedies?: unknown;
    publish?: unknown;
  } | null;

  if (!body || typeof body.summary !== 'string' || typeof body.recommendations !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'summary and recommendations are required.' },
      { status: 400 }
    );
  }

  const remedies = Array.isArray(body.remedies)
    ? body.remedies.filter((r): r is string => typeof r === 'string')
    : [];

  const result = await upsertConsultationDeliverable({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    summary: body.summary,
    recommendations: body.recommendations,
    remedies,
    publish: typeof body.publish === 'boolean' ? body.publish : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true, deliverable: result.deliverable });
}
