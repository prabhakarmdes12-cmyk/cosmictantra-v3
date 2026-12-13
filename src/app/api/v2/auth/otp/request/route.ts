import { NextResponse } from 'next/server';
import { requestOtp } from '@/server/auth/otp';

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as {
      phone?: unknown;
      purpose?: unknown;
      email?: unknown;
    } | null;

    if (!body || typeof body.phone !== 'string') {
      return NextResponse.json(
        { error: 'Phone number is required', code: 'INVALID_INPUT' },
        { status: 400 }
      );
    }

    const purpose = typeof body.purpose === 'string' ? body.purpose : 'LOGIN';
    const email = typeof body.email === 'string' ? body.email : undefined;
    const result = await requestOtp({ phone: body.phone, purpose, email });

    return NextResponse.json({
      ok: true,
      otpId: result.otpId,
      phone: result.phone,
      expiresAt: result.expiresAt.toISOString(),
      deliveryChannel: result.deliveryChannel,
      ...(result.devPreviewCode ? { devPreviewCode: result.devPreviewCode } : {}),
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'OTP_DELIVERY_NOT_CONFIGURED') {
      return NextResponse.json(
        {
          error: 'No OTP delivery provider is configured yet. Enter your email (if Resend is active) or configure WhatsApp/OTP webhook.',
          code: 'OTP_DELIVERY_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }
    const message = err instanceof Error && err.message === 'INVALID_PHONE'
      ? 'Please enter a valid 10-to-15 digit phone number.'
      : 'Unable to issue OTP right now.';
    return NextResponse.json({ error: message, code: 'INVALID_INPUT' }, { status: 400 });
  }
}
