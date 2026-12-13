import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  getApplicationByAccount,
  upsertApplicationDraft,
} from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const bundle = await getApplicationByAccount(auth.session.accountId);
  return NextResponse.json({
    ok: true,
    application: bundle.consultant,
    documents: bundle.documents,
    logs: bundle.logs,
  });
}

export async function PUT(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Invalid JSON payload.' },
      { status: 400 }
    );
  }

  const result = await upsertApplicationDraft({
    accountId: auth.session.accountId,
    phone: auth.session.phone || '',
    patch: {
      fullName: typeof body.fullName === 'string' ? body.fullName : undefined,
      displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
      email: typeof body.email === 'string' || body.email === null ? body.email : undefined,
      city: typeof body.city === 'string' ? body.city : undefined,
      state: typeof body.state === 'string' ? body.state : undefined,
      languages: Array.isArray(body.languages)
        ? body.languages.filter((x): x is string => typeof x === 'string')
        : undefined,
      expertise: Array.isArray(body.expertise)
        ? body.expertise.filter((x): x is string => typeof x === 'string')
        : undefined,
      yearsExperience:
        typeof body.yearsExperience === 'number' ? body.yearsExperience : undefined,
      biography:
        typeof body.biography === 'string' || body.biography === null ? body.biography : undefined,
      tradition:
        typeof body.tradition === 'string' || body.tradition === null ? body.tradition : undefined,
      qualifications:
        typeof body.qualifications === 'string' || body.qualifications === null
          ? body.qualifications
          : undefined,
      pricePerSession:
        typeof body.pricePerSession === 'number' ? body.pricePerSession : undefined,
      durationMinutes:
        typeof body.durationMinutes === 'number' ? body.durationMinutes : undefined,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true, application: result.consultant });
}
