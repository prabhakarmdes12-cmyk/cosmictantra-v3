import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import {
  createPujaServiceForPartner,
  getPartnerApplicationByAccount,
  togglePujaServiceActive,
} from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['PARTNER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const data = await getPartnerApplicationByAccount(auth.session.accountId);
  return NextResponse.json({ ok: true, partner: data.partner, services: data.services });
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ['PARTNER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, code: 'INVALID_INPUT', error: 'Invalid JSON.' }, { status: 400 });
  }

  const res = await createPujaServiceForPartner({
    accountId: auth.session.accountId,
    title: typeof body.title === 'string' ? body.title : '',
    deity: typeof body.deity === 'string' ? body.deity : '',
    category: typeof body.category === 'string' ? body.category : undefined,
    tithiRule: typeof body.tithiRule === 'string' ? body.tithiRule : undefined,
    durationLabel: typeof body.durationLabel === 'string' ? body.durationLabel : undefined,
    priceInr: Number(body.priceInr ?? 0),
    includedSamagri: typeof body.includedSamagri === 'boolean' ? body.includedSamagri : true,
    prasadShippingIncluded:
      typeof body.prasadShippingIncluded === 'boolean' ? body.prasadShippingIncluded : false,
    description: typeof body.description === 'string' ? body.description : undefined,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, service: res.service }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(req, ['PARTNER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    serviceId?: unknown;
    isActive?: unknown;
  } | null;
  if (!body || typeof body.serviceId !== 'string' || typeof body.isActive !== 'boolean') {
    return NextResponse.json({ ok: false, code: 'INVALID_INPUT', error: 'serviceId and isActive boolean required.' }, { status: 400 });
  }

  const res = await togglePujaServiceActive({
    accountId: auth.session.accountId,
    serviceId: body.serviceId,
    isActive: body.isActive,
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, service: res.service });
}
