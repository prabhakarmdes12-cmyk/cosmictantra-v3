import { NextResponse } from 'next/server';
import { getRawSessionToken } from '@/server/auth/rbac';
import { clearSessionCookie, revokeSessionToken } from '@/server/auth/session';

export async function POST(req: Request) {
  const token = await getRawSessionToken(req);
  await revokeSessionToken(token);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
