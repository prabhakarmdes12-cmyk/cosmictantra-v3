import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { getAdminAnalyticsOverview } from '@/server/analytics/adminMetrics';
import { isDatabaseConfigured } from '@/server/auth/store';
import { getRazorpayV2Secrets } from '@/server/bookings/razorpayV2';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ADMIN', 'SUPPORT_OPERATOR']);
  if (!auth.ok) return auth.response;

  const metrics = await getAdminAnalyticsOverview();
  const razorpay = getRazorpayV2Secrets();

  return NextResponse.json({
    ok: true,
    metrics,
    systemReadiness: {
      persistenceMode: isDatabaseConfigured() ? 'POSTGRES_CONNECTED' : 'MEMORY_FALLBACK',
      razorpayMode: razorpay?.mode ?? 'UNCONFIGURED',
      storageDriver: process.env.CT_STORAGE_DRIVER || 'LOCAL_PRIVATE',
      webhookNotifications: Boolean(process.env.CT_NOTIFY_WEBHOOK_URL),
    },
  });
}
