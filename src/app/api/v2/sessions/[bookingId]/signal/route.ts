import { NextResponse } from 'next/server';
import type { SignalMessageType } from '@/lib/sabha/signaling';
import { requireSession } from '@/server/auth/rbac';
import { relaySessionRtcSignal } from '@/server/delivery/repo';

export const dynamic = 'force-dynamic';

const ALLOWED_TYPES: ReadonlySet<SignalMessageType> = new Set([
  'JOIN_ROOM',
  'SDP_OFFER',
  'SDP_ANSWER',
  'ICE_CANDIDATE',
  'LEAVE_ROOM',
  'TRANSPORT_STATE',
  'HEARTBEAT',
]);

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    type?: unknown;
    payload?: unknown;
  } | null;

  if (!body || typeof body.type !== 'string' || !ALLOWED_TYPES.has(body.type as SignalMessageType)) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_SIGNAL_TYPE', error: 'Unsupported signaling message type.' },
      { status: 400 }
    );
  }

  const result = await relaySessionRtcSignal({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    type: body.type as SignalMessageType,
    payload:
      body.payload && typeof body.payload === 'object'
        ? (body.payload as Record<string, unknown>)
        : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json(
    { ok: true, inbox: result.inbox, roomSnapshot: result.roomSnapshot },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
