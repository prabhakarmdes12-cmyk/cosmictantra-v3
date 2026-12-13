import { db } from '@/lib/db';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';

export async function getAdminAnalyticsOverview() {
  if (assertDbOrMemoryAllowed()) {
    const [
      consultants,
      partners,
      pujaServicesCount,
      bookings,
      pujaOrders,
      reportOrders,
      payouts,
      recentLogs,
    ] = await Promise.all([
      db.astrologyConsultant.findMany({
        select: { verificationStatus: true, isAvailableNow: true },
      }) as Promise<Array<{ verificationStatus: string; isAvailableNow: boolean }>>,
      db.spiritualPartner.findMany({
        select: { verificationStatus: true },
      }) as Promise<Array<{ verificationStatus: string }>>,
      db.pujaService.count({ where: { isActive: true } }) as Promise<number>,
      db.astrologyConsultation.findMany({
        select: { status: true, paymentStatus: true, amount: true },
      }) as Promise<Array<{ status: string; paymentStatus: string; amount: number }>>,
      db.pujaOrder.findMany({
        select: { status: true, paymentStatus: true, amountInr: true },
      }) as Promise<Array<{ status: string; paymentStatus: string; amountInr: number }>>,
      db.reportOrder.findMany({
        select: { status: true, paymentStatus: true, amountInr: true },
      }) as Promise<Array<{ status: string; paymentStatus: string; amountInr: number }>>,
      db.practitionerPayout.findMany({
        select: { status: true, netInr: true },
      }) as Promise<Array<{ status: string; netInr: number }>>,
      db.verificationReviewLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
      }) as Promise<
        Array<{
          id: string;
          consultantId: string;
          actorAccountId: string;
          fromStatus: string | null;
          toStatus: string;
          reason: string | null;
          createdAt: Date;
        }>
      >,
    ]);

    return buildMetricsSummary({
      consultants,
      partners,
      pujaServicesCount,
      bookings,
      pujaOrders,
      reportOrders,
      payouts,
      recentLogs,
    });
  }

  const mem = getV2MemoryState();
  return buildMetricsSummary({
    consultants: Array.from(mem.consultants.values()),
    partners: Array.from(mem.partners.values()),
    pujaServicesCount: Array.from(mem.pujaServices.values()).filter((s) => s.isActive).length,
    bookings: Array.from(mem.bookings.values()),
    pujaOrders: Array.from(mem.pujaOrders.values()),
    reportOrders: Array.from(mem.reportOrders.values()),
    payouts: Array.from(mem.payouts.values()),
    recentLogs: [...mem.verificationLogs]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 15),
  });
}

function buildMetricsSummary(input: {
  consultants: Array<{ verificationStatus: string; isAvailableNow?: boolean }>;
  partners: Array<{ verificationStatus: string }>;
  pujaServicesCount: number;
  bookings: Array<{ status: string; paymentStatus: string; amount: number }>;
  pujaOrders: Array<{ status: string; paymentStatus: string; amountInr: number }>;
  reportOrders: Array<{ status: string; paymentStatus: string; amountInr: number }>;
  payouts: Array<{ status: string; netInr: number }>;
  recentLogs: Array<{
    id: string;
    consultantId: string;
    actorAccountId: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    createdAt: Date;
  }>;
}) {
  const astroByStatus = (s: string) =>
    input.consultants.filter((c) => c.verificationStatus === s).length;
  const partnerByStatus = (s: string) =>
    input.partners.filter((p) => p.verificationStatus === s).length;

  const paidBookings = input.bookings.filter((b) => b.paymentStatus === 'PAID');
  const consultGross = paidBookings.reduce((sum, b) => sum + b.amount, 0);

  const paidPujas = input.pujaOrders.filter((p) => p.paymentStatus === 'PAID');
  const pujaGross = paidPujas.reduce((sum, p) => sum + p.amountInr, 0);

  const paidReports = input.reportOrders.filter((r) => r.paymentStatus === 'PAID');
  const reportGross = paidReports.reduce((sum, r) => sum + r.amountInr, 0);

  return {
    launchTargets: {
      astrologersTarget: 10,
      astrologersApproved: astroByStatus('APPROVED'),
      templesTarget: 10,
      templesApproved: partnerByStatus('APPROVED'),
    },
    supply: {
      astrologersTotal: input.consultants.length,
      astrologersDraft: astroByStatus('DRAFT'),
      astrologersPendingReview: astroByStatus('SUBMITTED') + astroByStatus('UNDER_REVIEW'),
      astrologersApproved: astroByStatus('APPROVED'),
      astrologersAvailableNow: input.consultants.filter(
        (c) => c.verificationStatus === 'APPROVED' && c.isAvailableNow
      ).length,
      templesTotal: input.partners.length,
      templesPendingReview: partnerByStatus('SUBMITTED') + partnerByStatus('UNDER_REVIEW'),
      templesApproved: partnerByStatus('APPROVED'),
      activePujaServices: input.pujaServicesCount,
    },
    commerce: {
      consultationsTotal: input.bookings.length,
      consultationsPaid: paidBookings.length,
      consultationsCompleted: input.bookings.filter((b) => b.status === 'COMPLETED').length,
      consultationGrossInr: consultGross,
      pujaOrdersTotal: input.pujaOrders.length,
      pujaOrdersPaid: paidPujas.length,
      pujaOrdersCompleted: input.pujaOrders.filter((p) => p.status === 'COMPLETED').length,
      pujaGrossInr: pujaGross,
      reportOrdersTotal: input.reportOrders.length,
      reportOrdersReady: input.reportOrders.filter((r) => r.status === 'READY').length,
      reportOrdersFailed: input.reportOrders.filter((r) => r.status === 'FAILED').length,
      reportGrossInr: reportGross,
      totalGrossRevenueInr: consultGross + pujaGross + reportGross,
    },
    payouts: {
      pendingRequests: input.payouts.filter((p) => p.status === 'REQUESTED').length,
      paidCount: input.payouts.filter((p) => p.status === 'PAID').length,
      totalDisbursedNetInr: input.payouts
        .filter((p) => p.status === 'PAID')
        .reduce((sum, p) => sum + p.netInr, 0),
    },
    commissionRatePercent: 15,
    recentVerificationLogs: input.recentLogs,
  };
}
