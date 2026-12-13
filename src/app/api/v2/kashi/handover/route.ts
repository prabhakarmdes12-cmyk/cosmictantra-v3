import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { ALL_KASHI_HANDOVER_SCOPES } from '@/server/delivery/kashiHandoverContract';
import type { KashiHandoverScope } from '@/server/delivery/types';
import { authorizeKashiHandoverForBooking } from '@/server/kashi/orchestrator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    bookingId?: unknown;
    action?: unknown;
    allowedScopes?: unknown;
    question?: unknown;
    personId?: unknown;
    conversationRef?: unknown;
    customExcerpt?: unknown;
  } | null;

  if (
    !body ||
    typeof body.bookingId !== 'string' ||
    !body.bookingId.trim() ||
    (body.action !== 'GRANT' && body.action !== 'REVOKE')
  ) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'bookingId and action (GRANT | REVOKE) are required.' },
      { status: 400 }
    );
  }

  const scopes = Array.isArray(body.allowedScopes)
    ? body.allowedScopes.filter((s): s is KashiHandoverScope =>
        ALL_KASHI_HANDOVER_SCOPES.includes(s as KashiHandoverScope)
      )
    : undefined;

  const result = await authorizeKashiHandoverForBooking({
    session: auth.session,
    bookingId: body.bookingId.trim(),
    action: body.action,
    allowedScopes: scopes,
    question: typeof body.question === 'string' ? body.question : null,
    personId: typeof body.personId === 'string' ? body.personId : null,
    conversationRef: typeof body.conversationRef === 'string' ? body.conversationRef : null,
    customExcerpt: typeof body.customExcerpt === 'string' ? body.customExcerpt : null,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json(result);
}
