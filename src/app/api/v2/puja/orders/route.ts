import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { createPujaOrder, listSeekerPujaOrders } from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const orders = await listSeekerPujaOrders(auth.session.accountId);
  return NextResponse.json({ ok: true, orders });
}

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.partnerId !== 'string' || typeof body.serviceId !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'partnerId and serviceId are required.' },
      { status: 400 }
    );
  }

  const res = await createPujaOrder({
    seekerAccountId: auth.session.accountId,
    partnerId: body.partnerId,
    serviceId: body.serviceId,
    pjosPersonId: typeof body.pjosPersonId === 'string' ? body.pjosPersonId : null,
    devoteeName: typeof body.devoteeName === 'string' ? body.devoteeName : undefined,
    gotra: typeof body.gotra === 'string' ? body.gotra : null,
    birthNakshatra: typeof body.birthNakshatra === 'string' ? body.birthNakshatra : null,
    birthRashi: typeof body.birthRashi === 'string' ? body.birthRashi : null,
    sankalpaIntention: typeof body.sankalpaIntention === 'string' ? body.sankalpaIntention : '',
    preferredDate: typeof body.preferredDate === 'string' ? body.preferredDate : '',
    prasadAddress: typeof body.prasadAddress === 'string' ? body.prasadAddress : null,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, order: res.order }, { status: 201 });
}
