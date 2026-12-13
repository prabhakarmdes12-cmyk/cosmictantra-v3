import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { ALL_KASHI_HANDOVER_SCOPES } from '@/server/delivery/kashiHandoverContract';
import { updateKashiHandoverConsent } from '@/server/delivery/repo';
import type { KashiHandoverScope } from '@/server/delivery/types';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    action?: unknown;
    allowedScopes?: unknown;
    summaryExcerpt?: unknown;
    conversationRef?: unknown;
  } | null;

  if (!body || (body.action !== 'GRANT' && body.action !== 'REVOKE')) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'action must be GRANT or REVOKE.' },
      { status: 400 }
    );
  }

  const scopes = Array.isArray(body.allowedScopes)
    ? body.allowedScopes.filter((s): s is KashiHandoverScope =>
        ALL_KASHI_HANDOVER_SCOPES.includes(s as KashiHandoverScope)
      )
    : undefined;

  const result = await updateKashiHandoverConsent({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    action: body.action,
    allowedScopes: scopes,
    summaryExcerpt: typeof body.summaryExcerpt === 'string' ? body.summaryExcerpt : null,
    conversationRef: typeof body.conversationRef === 'string' ? body.conversationRef : null,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true, kashiHandover: result.kashiHandover });
}
