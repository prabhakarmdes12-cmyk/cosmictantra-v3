import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { updatePractitionerPrivateNotes } from '@/server/delivery/repo';

export const dynamic = 'force-dynamic';

export async function PUT(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as { privateNotes?: unknown } | null;
  if (!body || typeof body.privateNotes !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'privateNotes string is required.' },
      { status: 400 }
    );
  }

  const result = await updatePractitionerPrivateNotes({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    privateNotes: body.privateNotes,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true });
}
