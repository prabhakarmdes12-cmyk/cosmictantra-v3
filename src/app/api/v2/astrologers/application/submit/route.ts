import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { submitApplication } from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const result = await submitApplication(auth.session.accountId);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, application: result.consultant });
}
