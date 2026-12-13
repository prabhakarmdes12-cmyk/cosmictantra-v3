import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  joinOrLoadSessionWorkspace,
  postDurableSessionMessage,
} from '@/server/delivery/repo';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const loaded = await joinOrLoadSessionWorkspace({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    connectMedia: false,
  });

  if (!loaded.ok) {
    return NextResponse.json(
      { ok: false, code: loaded.code, error: loaded.error },
      { status: loaded.status }
    );
  }

  return NextResponse.json({ ok: true, messages: loaded.workspace.messages });
}

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as { body?: unknown } | null;
  if (!body || typeof body.body !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Message body string is required.' },
      { status: 400 }
    );
  }

  const result = await postDurableSessionMessage({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    body: body.body,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true, message: result.message }, { status: 201 });
}
