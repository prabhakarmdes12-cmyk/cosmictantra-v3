import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  joinOrLoadSessionWorkspace,
  transitionDeliveryState,
} from '@/server/delivery/repo';
import { DELIVERY_STATES, type SessionDeliveryState } from '@/server/delivery/types';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const connectMedia = searchParams.get('connect') === 'true';

  const result = await joinOrLoadSessionWorkspace({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    connectMedia,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json(
    { ok: true, ...result.workspace },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(
  req: Request,
  context: { params: { bookingId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    targetState?: unknown;
    reason?: unknown;
  } | null;

  if (
    !body ||
    typeof body.targetState !== 'string' ||
    !DELIVERY_STATES.includes(body.targetState as SessionDeliveryState)
  ) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Valid targetState is required.' },
      { status: 400 }
    );
  }

  const result = await transitionDeliveryState({
    bookingId: context.params.bookingId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
    targetState: body.targetState as SessionDeliveryState,
    reason: typeof body.reason === 'string' ? body.reason : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    ok: true,
    delivery: result.delivery,
    bookingStatus: result.bookingStatus,
  });
}
