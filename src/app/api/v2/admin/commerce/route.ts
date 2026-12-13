import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { issueRefundByAdmin, listBookingsForAdmin } from '@/server/bookings/repo';
import {
  listApplicationsForAdmin,
  listAllPayoutsForAdmin,
  processPayoutByAdmin,
  reviewPractitionerRevision,
} from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ADMIN', 'SUPPORT_OPERATOR']);
  if (!auth.ok) return auth.response;

  const [bookings, payouts, queue] = await Promise.all([
    listBookingsForAdmin(),
    listAllPayoutsForAdmin(),
    listApplicationsForAdmin('APPROVED'),
  ]);

  const pendingRevisions = queue
    .filter((entry) => Boolean(entry.consultant?.pendingRevision))
    .map((entry) => ({
      consultantId: entry.consultant!.id,
      displayName: entry.consultant!.displayName,
      pendingRevision: entry.consultant!.pendingRevision,
    }));

  return NextResponse.json({
    ok: true,
    bookings,
    payouts,
    pendingRevisions,
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ['ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    kind?: unknown;
    id?: unknown;
    action?: unknown;
    reason?: unknown;
  } | null;

  if (!body || typeof body.kind !== 'string' || typeof body.id !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'kind and id are required.' },
      { status: 400 }
    );
  }

  if (body.kind === 'PAYOUT') {
    const action =
      body.action === 'APPROVE' || body.action === 'PAID' || body.action === 'REJECT'
        ? body.action
        : null;
    if (!action) {
      return NextResponse.json({ ok: false, code: 'INVALID_ACTION', error: 'action must be APPROVE, PAID, or REJECT.' }, { status: 400 });
    }
    const res = await processPayoutByAdmin({
      payoutId: body.id,
      adminAccountId: auth.session.accountId,
      action,
      note: typeof body.reason === 'string' ? body.reason : undefined,
    });
    return res.ok
      ? NextResponse.json(res)
      : NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }

  if (body.kind === 'REFUND') {
    const res = await issueRefundByAdmin({
      bookingId: body.id,
      adminAccountId: auth.session.accountId,
      reason: typeof body.reason === 'string' ? body.reason : undefined,
    });
    return res.ok
      ? NextResponse.json(res)
      : NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }

  if (body.kind === 'REVISION') {
    const action = body.action === 'APPROVE' || body.action === 'REJECT' ? body.action : null;
    if (!action) {
      return NextResponse.json({ ok: false, code: 'INVALID_ACTION', error: 'action must be APPROVE or REJECT.' }, { status: 400 });
    }
    const res = await reviewPractitionerRevision({
      consultantId: body.id,
      adminAccountId: auth.session.accountId,
      action,
      reason: typeof body.reason === 'string' ? body.reason : undefined,
    });
    return res.ok
      ? NextResponse.json(res)
      : NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }

  return NextResponse.json({ ok: false, code: 'UNKNOWN_KIND', error: 'Unsupported commerce action kind.' }, { status: 400 });
}
