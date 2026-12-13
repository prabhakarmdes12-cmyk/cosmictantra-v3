import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  getPartnerApplicationByAccount,
  upsertPartnerApplicationDraft,
} from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const data = await getPartnerApplicationByAccount(auth.session.accountId);
  return NextResponse.json({
    ok: true,
    partner: data.partner,
    documents: data.documents,
    services: data.services,
  });
}

export async function PUT(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, code: 'INVALID_INPUT', error: 'Invalid request body.' }, { status: 400 });
  }

  const res = await upsertPartnerApplicationDraft({
    accountId: auth.session.accountId,
    phone: auth.session.phone || '',
    patch: {
      templeName: typeof body.templeName === 'string' ? body.templeName : undefined,
      deity: typeof body.deity === 'string' ? body.deity : undefined,
      tradition: typeof body.tradition === 'string' ? body.tradition : undefined,
      city: typeof body.city === 'string' ? body.city : undefined,
      state: typeof body.state === 'string' ? body.state : undefined,
      trustRegNumber: typeof body.trustRegNumber === 'string' ? body.trustRegNumber : undefined,
      priestName: typeof body.priestName === 'string' ? body.priestName : undefined,
      email: typeof body.email === 'string' ? body.email : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : undefined,
    },
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: 409 });
  }
  return NextResponse.json({ ok: true, partner: res.partner });
}
