import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireRole } from '@/server/auth/rbac';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import { getAdminAnalyticsOverview } from '@/server/analytics/adminMetrics';
import { isDatabaseConfigured } from '@/server/auth/store';
import { getRazorpayV2Secrets } from '@/server/bookings/razorpayV2';
import { listBookingsForAdmin } from '@/server/bookings/repo';
import { listPartnerApplicationsForAdmin } from '@/server/partners/repo';
import { listAllPayoutsForAdmin, listApplicationsForAdmin } from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

/**
 * Single-call consolidated overview for Chiti Console (/astrology & /projects/cosmic-tantra-1 bridge).
 * Avoids multiple cold-starts or duplicating CosmicTantra tables on Neon Free.
 */
export async function GET(req: Request) {
  const auth = await requireRole(req, ['ADMIN', 'SUPPORT_OPERATOR']);
  if (!auth.ok) return auth.response;

  const [metrics, applications, partners, bookings, payouts, pujaOrders, reportOrders] =
    await Promise.all([
      getAdminAnalyticsOverview(),
      listApplicationsForAdmin(),
      listPartnerApplicationsForAdmin(),
      listBookingsForAdmin(),
      listAllPayoutsForAdmin(),
      assertDbOrMemoryAllowed()
        ? (db.pujaOrder.findMany({
            orderBy: { createdAt: 'desc' },
            take: 30,
          }) as Promise<Array<Record<string, unknown>>>)
        : Promise.resolve(
            Array.from(getV2MemoryState().pujaOrders.values())
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
              .slice(0, 30)
          ),
      assertDbOrMemoryAllowed()
        ? (db.reportOrder.findMany({
            orderBy: { createdAt: 'desc' },
            take: 30,
          }) as Promise<Array<Record<string, unknown>>>)
        : Promise.resolve(
            Array.from(getV2MemoryState().reportOrders.values())
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
              .slice(0, 30)
          ),
    ]);

  const razorpay = getRazorpayV2Secrets();
  const otpDeliveryConfigured = Boolean(
    process.env.RESEND_API_KEY?.trim() ||
      process.env.CT_OTP_WEBHOOK_URL?.trim() ||
      (process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim())
  );

  return NextResponse.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    metrics,
    applications: applications.slice(0, 50),
    partners: partners.slice(0, 50),
    bookings: bookings.slice(0, 50),
    payouts: payouts.slice(0, 50),
    pujaOrders,
    reportOrders,
    systemReadiness: {
      persistenceMode: isDatabaseConfigured() ? 'POSTGRES_CONNECTED' : 'MEMORY_FALLBACK',
      razorpayMode: razorpay?.mode ?? 'UNCONFIGURED',
      storageDriver: (process.env.CT_STORAGE_DRIVER || 'LOCAL_PRIVATE').toUpperCase(),
      otpDeliveryConfigured,
      consoleBridgeConfigured: Boolean(process.env.CT_CONSOLE_ADMIN_SECRET?.trim()),
    },
  });
}
