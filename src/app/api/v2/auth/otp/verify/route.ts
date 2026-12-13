import { NextResponse } from 'next/server';
import { verifyOtp } from '@/server/auth/otp';
import {
  attachSessionCookie,
  createUserSession,
  resolveOrCreatePhoneAccount,
} from '@/server/auth/session';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    phone?: unknown;
    otp?: unknown;
    purpose?: unknown;
    displayName?: unknown;
    anonymousToken?: unknown;
  } | null;

  if (!body || typeof body.phone !== 'string' || typeof body.otp !== 'string') {
    return NextResponse.json(
      { error: 'Phone and 6-digit OTP are required.', code: 'INVALID_INPUT' },
      { status: 400 }
    );
  }

  const purpose = typeof body.purpose === 'string' ? body.purpose : 'LOGIN';
  const verified = await verifyOtp({ phone: body.phone, otp: body.otp, purpose });

  if (!verified.ok) {
    const status = verified.code === 'OTP_LOCKED' ? 429 : verified.code === 'OTP_INVALID' ? 401 : 400;
    return NextResponse.json(
      {
        error: verified.error,
        code: verified.code,
        attemptsRemaining: verified.attemptsRemaining,
      },
      { status }
    );
  }

  const account = await resolveOrCreatePhoneAccount({
    phone: verified.phone,
    displayName: typeof body.displayName === 'string' ? body.displayName.trim() : null,
    anonymousToken: typeof body.anonymousToken === 'string' ? body.anonymousToken : null,
  });

  const { rawToken, principal } = await createUserSession({
    accountId: account.accountId,
    userAgent: req.headers.get('user-agent'),
    ipAddress: req.headers.get('x-forwarded-for') ?? null,
  });

  const res = NextResponse.json({
    ok: true,
    session: {
      accountId: principal.accountId,
      displayName: principal.displayName,
      phone: principal.phone,
      roles: principal.roles,
      activeRole: principal.activeRole,
      expiresAt: principal.expiresAt.toISOString(),
    },
  });
  attachSessionCookie(res, rawToken, principal.expiresAt);
  return res;
}
