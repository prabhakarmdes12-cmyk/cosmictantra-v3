import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { isDatabaseConfigured } from '@/server/auth/store';
import { getRazorpayV2Secrets } from '@/server/bookings/razorpayV2';
import { getPrivateStorageRoot } from '@/server/practitioners/privateStorage';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dbReady = isDatabaseConfigured();
  let dbPingOk = false;
  let schemaReady = false;
  if (dbReady) {
    try {
      await db.$queryRawUnsafe('SELECT 1');
      dbPingOk = true;
      try {
        await db.pjosAccount.count();
        schemaReady = true;
      } catch {
        schemaReady = false;
      }
    } catch {
      dbPingOk = false;
    }
  }

  let ephemerisOk = false;
  try {
    const snap = getCanonicalJyotishSnapshot({
      birthDate: '1990-01-15',
      birthTime: '06:30',
      latitude: 25.3176,
      longitude: 82.9739,
      timezone: 5.5,
      locationName: 'Varanasi',
    });
    ephemerisOk = Boolean(snap.lagna?.rashiName);
  } catch {
    ephemerisOk = false;
  }

  const razorpay = getRazorpayV2Secrets();
  const isProd = process.env.NODE_ENV === 'production';

  return NextResponse.json({
    ok: ephemerisOk && (!isProd || Boolean(process.env.CT_SESSION_SECRET)),
    environment: process.env.NODE_ENV || 'development',
    persistenceMode: dbReady ? (dbPingOk ? 'POSTGRES_CONNECTED' : 'POSTGRES_ERROR') : 'MEMORY_FALLBACK',
    schemaReady,
    databaseRequired: process.env.CT_REQUIRE_DB === 'true',
    ephemerisOk,
    sessionSecretConfigured: Boolean(process.env.CT_SESSION_SECRET),
    otpDevOverrideActive: !isProd && Boolean(process.env.CT_DEV_OTP_CODE),
    razorpayMode: razorpay?.mode ?? 'UNCONFIGURED',
    storageDriver: process.env.CT_STORAGE_DRIVER || 'LOCAL_PRIVATE',
    storageRootConfigured: Boolean(getPrivateStorageRoot()),
    webhookNotifyConfigured: Boolean(process.env.CT_NOTIFY_WEBHOOK_URL),
    otpDeliveryConfigured: Boolean(
      process.env.RESEND_API_KEY?.trim() ||
        process.env.CT_OTP_WEBHOOK_URL?.trim() ||
        (process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim())
    ),
    consoleBridgeConfigured: Boolean(process.env.CT_CONSOLE_ADMIN_SECRET?.trim()),
    checkedAt: new Date().toISOString(),
  });
}
