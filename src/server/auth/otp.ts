import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { assertDbOrMemoryAllowed, getV2MemoryState, hmacSha256Hex } from './store';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  throw new Error('INVALID_PHONE');
}

function hashOtp(phone: string, purpose: string, otp: string): string {
  return hmacSha256Hex(`otp:${phone}:${purpose}:${otp}`);
}

function generateSixDigitOtp(): string {
  const devCode = process.env.CT_DEV_OTP_CODE;
  if (process.env.NODE_ENV !== 'production' && devCode && /^\d{6}$/.test(devCode)) {
    return devCode;
  }
  return String(crypto.randomInt(100000, 1000000));
}

export type OtpDeliveryChannel = 'DEV_OVERRIDE' | 'EMAIL_RESEND' | 'WEBHOOK' | 'WHATSAPP' | 'NONE';

async function deliverOtp(input: {
  phone: string;
  otp: string;
  purpose: string;
  email?: string;
}): Promise<OtpDeliveryChannel> {
  const isProd = process.env.NODE_ENV === 'production';
  const showDevCode =
    !isProd && Boolean(process.env.CT_DEV_OTP_CODE && /^\d{6}$/.test(process.env.CT_DEV_OTP_CODE));

  if (showDevCode) {
    return 'DEV_OVERRIDE';
  }

  const email = input.email?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL?.trim() || 'CosmicTantra <onboarding@resend.dev>',
        to: [email],
        subject: `CosmicTantra Verification Code: ${input.otp}`,
        text: `Your CosmicTantra ${input.purpose} verification code for ${input.phone} is ${input.otp}. Valid for 5 minutes. Do not share this code.`,
      }),
    });
    if (res.ok) {
      return 'EMAIL_RESEND';
    }
    console.warn('[otp] Resend email dispatch failed:', res.status);
  }

  const webhookUrl = process.env.CT_OTP_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.CT_OTP_WEBHOOK_SECRET
          ? { 'x-ct-otp-secret': process.env.CT_OTP_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify({
        phone: input.phone,
        email: email || undefined,
        otp: input.otp,
        purpose: input.purpose,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      }),
    });
    if (res.ok) {
      return 'WEBHOOK';
    }
    console.warn('[otp] Webhook dispatch failed:', res.status);
  }

  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const waToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  if (waPhoneId && waToken) {
    const templateName = process.env.WHATSAPP_OTP_TEMPLATE?.trim();
    const payload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: input.phone.replace(/^\+/, ''),
          type: 'template',
          template: {
            name: templateName,
            language: { code: process.env.WHATSAPP_OTP_LANG?.trim() || 'en' },
            components: [
              { type: 'body', parameters: [{ type: 'text', text: input.otp }] },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: input.phone.replace(/^\+/, ''),
          text: {
            body: `CosmicTantra verification code: ${input.otp}. Valid for 5 minutes.`,
          },
        };
    const res = await fetch(`https://graph.facebook.com/v18.0/${waPhoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${waToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return 'WHATSAPP';
    }
    console.warn('[otp] WhatsApp dispatch failed:', res.status);
  }

  if (isProd) {
    throw new Error('OTP_DELIVERY_NOT_CONFIGURED');
  }
  return 'NONE';
}

export async function requestOtp(input: {
  phone: string;
  purpose?: string;
  email?: string;
}): Promise<{
  otpId: string;
  phone: string;
  expiresAt: Date;
  deliveryChannel: OtpDeliveryChannel;
  devPreviewCode?: string;
}> {
  const phone = normalizePhone(input.phone);
  const purpose = (input.purpose || 'LOGIN').trim().toUpperCase();
  const otp = generateSixDigitOtp();
  const otpHash = hashOtp(phone, purpose, otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  const showDevCode =
    process.env.NODE_ENV !== 'production' &&
    Boolean(process.env.CT_DEV_OTP_CODE && /^\d{6}$/.test(process.env.CT_DEV_OTP_CODE));

  if (assertDbOrMemoryAllowed()) {
    await db.otpVerification.updateMany({
      where: { phone, purpose, verifiedAt: null },
      data: { expiresAt: new Date(0) },
    });
    const created = await db.otpVerification.create({
      data: { phone, otpHash, purpose, expiresAt, attempts: 0 },
    });
    const deliveryChannel = await deliverOtp({
      phone,
      otp,
      purpose,
      email: input.email,
    });
    return {
      otpId: created.id,
      phone,
      expiresAt: created.expiresAt,
      deliveryChannel,
      ...(showDevCode ? { devPreviewCode: otp } : {}),
    };
  }

  const mem = getV2MemoryState();
  for (const row of mem.otps) {
    if (row.phone === phone && row.purpose === purpose && !row.verifiedAt) {
      row.expiresAt = new Date(0);
    }
  }
  const id = `otp-${crypto.randomUUID()}`;
  mem.otps.push({
    id,
    phone,
    otpHash,
    purpose,
    expiresAt,
    verifiedAt: null,
    attempts: 0,
    createdAt: now,
  });

  const deliveryChannel = await deliverOtp({
    phone,
    otp,
    purpose,
    email: input.email,
  });

  return {
    otpId: id,
    phone,
    expiresAt,
    deliveryChannel,
    ...(showDevCode ? { devPreviewCode: otp } : {}),
  };
}

export type VerifyOtpResult =
  | { ok: true; phone: string }
  | {
      ok: false;
      code: 'OTP_INVALID' | 'OTP_EXPIRED' | 'OTP_LOCKED' | 'INVALID_INPUT';
      error: string;
      attemptsRemaining?: number;
    };

export async function verifyOtp(input: {
  phone: string;
  otp: string;
  purpose?: string;
}): Promise<VerifyOtpResult> {
  let phone: string;
  try {
    phone = normalizePhone(input.phone);
  } catch {
    return { ok: false, code: 'INVALID_INPUT', error: 'Enter a valid mobile number.' };
  }

  const code = input.otp.trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, code: 'OTP_INVALID', error: 'OTP must be a 6-digit number.' };
  }

  const purpose = (input.purpose || 'LOGIN').trim().toUpperCase();
  const now = new Date();
  const expectedHash = hashOtp(phone, purpose, code);

  if (assertDbOrMemoryAllowed()) {
    const latest = await db.otpVerification.findFirst({
      where: { phone, purpose, verifiedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest) {
      return { ok: false, code: 'OTP_EXPIRED', error: 'No active OTP found. Please request a new code.' };
    }
    if (latest.expiresAt.getTime() <= now.getTime()) {
      return { ok: false, code: 'OTP_EXPIRED', error: 'OTP expired. Please request a new code.' };
    }
    if (latest.attempts >= OTP_MAX_ATTEMPTS) {
      return {
        ok: false,
        code: 'OTP_LOCKED',
        error: 'Too many failed attempts. Please request a new OTP.',
        attemptsRemaining: 0,
      };
    }

    const match = crypto.timingSafeEqual(
      Buffer.from(expectedHash, 'hex'),
      Buffer.from(latest.otpHash, 'hex')
    );

    if (!match) {
      const nextAttempts = latest.attempts + 1;
      await db.otpVerification.update({
        where: { id: latest.id },
        data: { attempts: nextAttempts },
      });
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        return {
          ok: false,
          code: 'OTP_LOCKED',
          error: 'Too many failed attempts. Please request a new OTP.',
          attemptsRemaining: 0,
        };
      }
      return {
        ok: false,
        code: 'OTP_INVALID',
        error: 'Incorrect OTP code.',
        attemptsRemaining: OTP_MAX_ATTEMPTS - nextAttempts,
      };
    }

    await db.otpVerification.update({
      where: { id: latest.id },
      data: { verifiedAt: now },
    });
    return { ok: true, phone };
  }

  const mem = getV2MemoryState();
  let latest = undefined;
  for (let i = mem.otps.length - 1; i >= 0; i -= 1) {
    const row = mem.otps[i];
    if (row.phone === phone && row.purpose === purpose && !row.verifiedAt && row.expiresAt.getTime() > 0) {
      latest = row;
      break;
    }
  }
  if (!latest) {
    return { ok: false, code: 'OTP_EXPIRED', error: 'No active OTP found. Please request a new code.' };
  }
  if (latest.expiresAt.getTime() <= now.getTime()) {
    return { ok: false, code: 'OTP_EXPIRED', error: 'OTP expired. Please request a new code.' };
  }
  if (latest.attempts >= OTP_MAX_ATTEMPTS) {
    return {
      ok: false,
      code: 'OTP_LOCKED',
      error: 'Too many failed attempts. Please request a new OTP.',
      attemptsRemaining: 0,
    };
  }

  const match = crypto.timingSafeEqual(
    Buffer.from(expectedHash, 'hex'),
    Buffer.from(latest.otpHash, 'hex')
  );

  if (!match) {
    latest.attempts += 1;
    if (latest.attempts >= OTP_MAX_ATTEMPTS) {
      return {
        ok: false,
        code: 'OTP_LOCKED',
        error: 'Too many failed attempts. Please request a new OTP.',
        attemptsRemaining: 0,
      };
    }
    return {
      ok: false,
      code: 'OTP_INVALID',
      error: 'Incorrect OTP code.',
      attemptsRemaining: OTP_MAX_ATTEMPTS - latest.attempts,
    };
  }

  latest.verifiedAt = now;
  return { ok: true, phone };
}
