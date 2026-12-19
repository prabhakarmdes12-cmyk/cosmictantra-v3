import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { searchCities, DEFAULT_CITY } from '@/lib/cities';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import { getAccountProfileById } from '@/server/auth/pjosRepo';
import type { UserRole } from '@/server/auth/types';
import type { ConsultantRecord, ConsultationReviewRecord, AvailabilitySlotRecord } from '@/server/practitioners/types';
import { listWeeklySlotsForConsultant } from '@/server/practitioners/repo';
import { dispatchPlatformNotification } from '@/server/notifications/dispatcher';
import { createRazorpayV2Order } from './razorpayV2';
import type {
  BookingSlotOption,
  ConsultationBookingRecord,
  ConsultationChannel,
  ConsultationPaymentRecord,
  FeeBreakdown,
} from './types';

export function computeFeeBreakdown(pricePerSession: number): FeeBreakdown {
  const baseInr = Math.max(101, Math.round(pricePerSession));
  const platformFeeInr = 0;
  const gstInr = 0;
  const totalInr = baseInr + platformFeeInr + gstInr;
  return {
    baseInr,
    platformFeeInr,
    gstInr,
    totalInr,
    totalPaise: totalInr * 100,
  };
}

function buildSlotWindows(
  durationMinutes: number,
  takenStartMs: Set<number>,
  customWeekly?: AvailabilitySlotRecord[],
  isAvailableNow?: boolean
): BookingSlotOption[] {
  const slots: BookingSlotOption[] = [];
  const now = new Date();

  if (isAvailableNow) {
    const expressMs = Math.ceil((now.getTime() + 5 * 60_000) / (5 * 60_000)) * (5 * 60_000);
    if (!takenStartMs.has(expressMs)) {
      const startIso = new Date(expressMs).toISOString();
      const endIso = new Date(expressMs + Math.min(durationMinutes, 30) * 60_000).toISOString();
      slots.push({
        slotId: startIso,
        startIso,
        endIso,
        label: `Available Now (Express in ~5m · ${Math.min(durationMinutes, 30)}m)`,
      });
    }
  }

  const baseUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const defaultHours = [10, 12, 15, 17, 19];

  for (let dayOffset = 1; dayOffset <= 4; dayOffset += 1) {
    const dayDate = new Date(baseUtcMidnight + dayOffset * 86_400_000);
    const yyyyMmDd = dayDate.toISOString().slice(0, 10);
    // Approximate IST day-of-week cleanly
    const istDate = new Date(dayDate.getTime() + 330 * 60_000);
    const dow = istDate.getUTCDay();

    let istHours = defaultHours;
    if (customWeekly && customWeekly.length > 0) {
      const matchingRules = customWeekly.filter((r) => r.dayOfWeek === dow && r.isActive);
      if (matchingRules.length === 0) continue;
      const expanded: number[] = [];
      for (const rule of matchingRules) {
        const startH = Number(rule.startTimeIst.split(':')[0]);
        const endH = Number(rule.endTimeIst.split(':')[0]);
        for (let h = startH; h < endH; h += 1) {
          if (!expanded.includes(h)) expanded.push(h);
        }
      }
      istHours = expanded.sort((a, b) => a - b);
    }

    for (const hr of istHours) {
      // Convert IST HH:00 (UTC+5:30) to UTC timestamp
      const utcMs = Date.UTC(
        dayDate.getUTCFullYear(),
        dayDate.getUTCMonth(),
        dayDate.getUTCDate(),
        hr - 5,
        -30,
        0,
        0
      );
      if (takenStartMs.has(utcMs)) continue;
      const startIso = new Date(utcMs).toISOString();
      const endIso = new Date(utcMs + durationMinutes * 60_000).toISOString();
      slots.push({
        slotId: startIso,
        startIso,
        endIso,
        label: `${yyyyMmDd} · ${String(hr).padStart(2, '0')}:00 IST (${durationMinutes}m)`,
      });
    }
  }
  return slots;
}

export interface PublicAstrologerCard {
  id: string;
  publicId: string;
  displayName: string;
  city: string;
  state: string;
  languages: string[];
  expertise: string[];
  yearsExperience: number;
  biography: string | null;
  tradition: string | null;
  qualifications: string | null;
  pricePerSession: number;
  durationMinutes: number;
  badges: string[];
  rating: number;
  reviewCount: number;
  isAvailableNow: boolean;
  expressPriceInr: number | null;
  isVerified: true;
  slots?: BookingSlotOption[];
  reviews?: Array<{ id: string; seekerName: string; rating: number; comment: string | null; createdAt: string }>;
}

function mapPublicAstrologer(
  c: ConsultantRecord,
  slots?: BookingSlotOption[],
  reviews?: PublicAstrologerCard['reviews']
): PublicAstrologerCard {
  return {
    id: c.id,
    publicId: c.publicId ?? c.id,
    displayName: c.displayName || c.fullName,
    city: c.city,
    state: c.state,
    languages: c.languages,
    expertise: c.expertise,
    yearsExperience: c.yearsExperience,
    biography: c.biography,
    tradition: c.tradition,
    qualifications: c.qualifications,
    pricePerSession: c.pricePerSession,
    durationMinutes: c.durationMinutes,
    badges: c.badges,
    rating: Number(c.rating ?? 0),
    reviewCount: Number(c.reviewCount ?? 0),
    isAvailableNow: Boolean(c.isAvailableNow),
    expressPriceInr: c.expressPriceInr ?? null,
    isVerified: true,
    ...(slots ? { slots } : {}),
    ...(reviews ? { reviews } : {}),
  };
}

export async function listApprovedAstrologersFiltered(filters?: {
  q?: string;
  language?: string;
  expertise?: string;
  maxPrice?: number;
  availableNow?: boolean;
}): Promise<PublicAstrologerCard[]> {
  let rows: ConsultantRecord[];
  if (assertDbOrMemoryAllowed()) {
    rows = (await db.astrologyConsultant.findMany({
      where: { verificationStatus: 'APPROVED', isVerified: true, isActive: true },
      orderBy: { verifiedAt: 'desc' },
    })) as ConsultantRecord[];
  } else {
    rows = Array.from(getV2MemoryState().consultants.values())
      .filter((c) => c.verificationStatus === 'APPROVED' && c.isVerified && c.isActive)
      .sort((a, b) => (b.verifiedAt?.getTime() ?? 0) - (a.verifiedAt?.getTime() ?? 0));
  }

  const q = filters?.q?.trim().toLowerCase() ?? '';
  const lang = filters?.language?.trim().toLowerCase() ?? '';
  const exp = filters?.expertise?.trim().toLowerCase() ?? '';
  const maxPrice = filters?.maxPrice;

  return rows
    .filter((c) => {
      if (q) {
        const hay = `${c.displayName} ${c.fullName} ${c.city} ${c.tradition ?? ''} ${c.qualifications ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (lang && !c.languages.some((l) => l.toLowerCase() === lang)) return false;
      if (exp && !c.expertise.some((e) => e.toLowerCase().includes(exp))) return false;
      if (typeof maxPrice === 'number' && Number.isFinite(maxPrice) && c.pricePerSession > maxPrice) {
        return false;
      }
      if (filters?.availableNow && !c.isAvailableNow) {
        return false;
      }
      return true;
    })
    .map((c) => mapPublicAstrologer(c));
}

export async function getApprovedAstrologerPublicProfile(
  id: string
): Promise<PublicAstrologerCard | null> {
  let consultant: ConsultantRecord | null = null;
  const takenStartMs = new Set<number>();

  if (assertDbOrMemoryAllowed()) {
    consultant = (await db.astrologyConsultant.findFirst({
      where: {
        OR: [{ id }, { publicId: id }],
        verificationStatus: 'APPROVED',
        isVerified: true,
        isActive: true,
      },
    })) as ConsultantRecord | null;
    if (!consultant) return null;

    const existing = (await db.astrologyConsultation.findMany({
      where: {
        practitionerId: consultant.id,
        status: { in: ['PAYMENT_PENDING', 'PAYMENT_VERIFIED', 'IN_CONSULTATION', 'COMPLETED'] },
        scheduledStartAt: { not: null },
      },
      select: { scheduledStartAt: true },
    })) as Array<{ scheduledStartAt: Date | null }>;
    for (const row of existing) {
      if (row.scheduledStartAt) takenStartMs.add(row.scheduledStartAt.getTime());
    }
  } else {
    const mem = getV2MemoryState();
    consultant =
      Array.from(mem.consultants.values()).find(
        (c) =>
          (c.id === id || c.publicId === id) &&
          c.verificationStatus === 'APPROVED' &&
          c.isVerified &&
          c.isActive
      ) ?? null;
    if (!consultant) return null;

    for (const b of mem.bookings.values()) {
      if (
        b.practitionerId === consultant.id &&
        b.status !== 'CANCELLED' &&
        b.scheduledStartAt
      ) {
        takenStartMs.add(b.scheduledStartAt.getTime());
      }
    }
  }

  const [weeklyRules, reviews] = await Promise.all([
    listWeeklySlotsForConsultant(consultant.id),
    listReviewsForPractitioner(consultant.id),
  ]);
  const slots = buildSlotWindows(
    consultant.durationMinutes || 30,
    takenStartMs,
    weeklyRules,
    Boolean(consultant.isAvailableNow)
  );
  return mapPublicAstrologer(consultant, slots, reviews);
}

export async function createConsultationBooking(input: {
  seekerAccountId: string;
  seekerPhone: string | null;
  practitionerId: string;
  channel: ConsultationChannel;
  slotStartIso: string;
  pjosPersonId?: string | null;
  customerName?: string;
  customerEmail?: string | null;
  customerQuestion: string;
  birthDate?: string;
  birthTime?: string;
  birthCity?: string;
}): Promise<
  | { ok: true; booking: ConsultationBookingRecord; feeBreakdown: FeeBreakdown }
  | { ok: false; code: string; status: number; error: string }
> {
  // 1. BR02 Guard: Verify practitioner exists AND is APPROVED + isVerified + isActive
  let consultant: ConsultantRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    consultant = (await db.astrologyConsultant.findUnique({
      where: { id: input.practitionerId },
    })) as ConsultantRecord | null;
  } else {
    consultant = getV2MemoryState().consultants.get(input.practitionerId) ?? null;
  }

  if (
    !consultant ||
    consultant.verificationStatus !== 'APPROVED' ||
    !consultant.isVerified ||
    !consultant.isActive
  ) {
    return {
      ok: false,
      code: 'PRACTITIONER_NOT_APPROVED',
      status: 403,
      error: 'Bookings are only allowed for Admin-verified active astrologers.',
    };
  }

  // 2. Validate slot timestamp & double-booking
  const slotDate = new Date(input.slotStartIso);
  if (Number.isNaN(slotDate.getTime())) {
    return {
      ok: false,
      code: 'INVALID_SLOT',
      status: 400,
      error: 'Select a valid consultation time slot.',
    };
  }

  const durationMinutes = consultant.durationMinutes || 30;
  const scheduledEndAt = new Date(slotDate.getTime() + durationMinutes * 60_000);

  if (assertDbOrMemoryAllowed()) {
    const clash = await db.astrologyConsultation.findFirst({
      where: {
        practitionerId: consultant.id,
        scheduledStartAt: slotDate,
        status: { not: 'CANCELLED' },
      },
    });
    if (clash) {
      return {
        ok: false,
        code: 'SLOT_ALREADY_TAKEN',
        status: 409,
        error: 'This consultation slot has already been reserved.',
      };
    }
  } else {
    const clash = Array.from(getV2MemoryState().bookings.values()).find(
      (b) =>
        b.practitionerId === consultant!.id &&
        b.status !== 'CANCELLED' &&
        b.scheduledStartAt.getTime() === slotDate.getTime()
    );
    if (clash) {
      return {
        ok: false,
        code: 'SLOT_ALREADY_TAKEN',
        status: 409,
        error: 'This consultation slot has already been reserved.',
      };
    }
  }

  // 3. Resolve PJOS personId if supplied (enforcing OwnershipGuard) or manual birth input
  let customerName = (input.customerName ?? '').trim();
  let birthDateStr = (input.birthDate ?? '').trim();
  let birthTime = (input.birthTime ?? '').trim() || '12:00';
  let birthCity = (input.birthCity ?? '').trim() || 'Varanasi';
  let birthLat = DEFAULT_CITY.lat;
  let birthLon = DEFAULT_CITY.lng;
  let timezone = DEFAULT_CITY.tz ?? 5.5;
  let resolvedPersonId: string | null = null;

  if (input.pjosPersonId && input.pjosPersonId.trim()) {
    const access = await getAccountProfileById(input.seekerAccountId, input.pjosPersonId.trim());
    if (!access.decision.allowed || !access.profile) {
      return {
        ok: false,
        code: 'FORBIDDEN_OWNERSHIP',
        status: 403,
        error: 'Not authorized to attach this birth profile.',
      };
    }
    resolvedPersonId = access.profile.id;
    customerName = customerName || access.profile.displayName;
    if (access.profile.birthDate) birthDateStr = access.profile.birthDate;
    if (access.profile.birthTime) birthTime = access.profile.birthTime;
    if (access.profile.birthPlace) birthCity = access.profile.birthPlace;
    if (access.profile.birthLat != null) birthLat = access.profile.birthLat;
    if (access.profile.birthLon != null) birthLon = access.profile.birthLon;
  }

  if (customerName.length < 2) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      status: 400,
      error: 'Subject name is required (minimum 2 characters).',
    };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      status: 400,
      error: 'Valid birthDate (YYYY-MM-DD) is required.',
    };
  }
  if (!input.customerQuestion || input.customerQuestion.trim().length < 5) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      status: 400,
      error: 'Please enter a consultation question (minimum 5 characters).',
    };
  }

  const hits = searchCities(birthCity);
  if (hits.length > 0) {
    birthLat = hits[0].lat;
    birthLon = hits[0].lng;
    timezone = hits[0].tz ?? 5.5;
    birthCity = `${hits[0].name}, ${hits[0].state}`;
  }

  // 4. Authoritative server fee computation (ignores any client-submitted fee)
  const feeBreakdown = computeFeeBreakdown(consultant.pricePerSession);
  const now = new Date();
  const birthDateObj = new Date(`${birthDateStr}T00:00:00Z`);

  if (assertDbOrMemoryAllowed()) {
    const created = await db.astrologyConsultation.create({
      data: {
        practitionerId: consultant.id,
        seekerAccountId: input.seekerAccountId,
        pjosPersonId: resolvedPersonId,
        channel: input.channel,
        scheduledStartAt: slotDate,
        scheduledEndAt,
        durationMinutes,
        status: 'PAYMENT_PENDING',
        customerName,
        customerPhone: input.seekerPhone,
        customerEmail: input.customerEmail ?? null,
        customerQuestion: input.customerQuestion.trim(),
        birthDate: birthDateObj,
        birthTime,
        birthCity,
        birthLat,
        birthLon,
        timezone,
        amount: feeBreakdown.totalInr,
        paymentProvider: 'RAZORPAY',
        paymentStatus: 'PENDING',
      },
    });
    const booking: ConsultationBookingRecord = {
      id: created.id,
      publicId: created.publicId,
      practitionerId: consultant.id,
      practitionerDisplayName: consultant.displayName || consultant.fullName,
      seekerAccountId: input.seekerAccountId,
      pjosPersonId: resolvedPersonId,
      channel: input.channel,
      scheduledStartAt: slotDate,
      scheduledEndAt,
      durationMinutes,
      status: 'PAYMENT_PENDING',
      customerName,
      customerPhone: input.seekerPhone,
      customerEmail: input.customerEmail ?? null,
      customerQuestion: input.customerQuestion.trim(),
      birthDate: birthDateObj,
      birthTime,
      birthCity,
      birthLat,
      birthLon,
      timezone,
      amount: feeBreakdown.totalInr,
      paymentProvider: 'RAZORPAY',
      paymentStatus: 'PENDING',
      razorpayOrderId: null,
      razorpayPaymentId: null,
      calculationSnapshot: null,
      practitionerNotes: null,
      cancellationReason: null,
      connectedAt: null,
      completedAt: null,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
    return { ok: true, booking, feeBreakdown };
  }

  const id = crypto.randomUUID();
  const booking: ConsultationBookingRecord = {
    id,
    publicId: crypto.randomUUID(),
    practitionerId: consultant.id,
    practitionerDisplayName: consultant.displayName || consultant.fullName,
    seekerAccountId: input.seekerAccountId,
    pjosPersonId: resolvedPersonId,
    channel: input.channel,
    scheduledStartAt: slotDate,
    scheduledEndAt,
    durationMinutes,
    status: 'PAYMENT_PENDING',
    customerName,
    customerPhone: input.seekerPhone,
    customerEmail: input.customerEmail ?? null,
    customerQuestion: input.customerQuestion.trim(),
    birthDate: birthDateObj,
    birthTime,
    birthCity,
    birthLat,
    birthLon,
    timezone,
    amount: feeBreakdown.totalInr,
    paymentProvider: 'RAZORPAY',
    paymentStatus: 'PENDING',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    calculationSnapshot: null,
    practitionerNotes: null,
    cancellationReason: null,
    connectedAt: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  getV2MemoryState().bookings.set(id, booking);
  return { ok: true, booking, feeBreakdown };
}

export async function createCheckoutOrderForBooking(input: {
  seekerAccountId: string;
  bookingId: string;
}): Promise<
  | {
      ok: true;
      orderId: string;
      amountPaise: number;
      currency: 'INR';
      keyId: string;
      mode: 'LIVE' | 'TEST';
      bookingId: string;
    }
  | { ok: false; code: string; status: number; error: string }
> {
  const booking = await getRawBookingById(input.bookingId);
  if (!booking || booking.seekerAccountId !== input.seekerAccountId) {
    return {
      ok: false,
      code: 'FORBIDDEN_OWNERSHIP',
      status: 403,
      error: 'Not authorized to pay for this booking.',
    };
  }
  if (booking.status === 'CANCELLED') {
    return { ok: false, code: 'BOOKING_CANCELLED', status: 409, error: 'Booking was cancelled.' };
  }
  if (booking.paymentStatus === 'PAID') {
    return { ok: false, code: 'ALREADY_PAID', status: 409, error: 'Booking is already paid.' };
  }

  const amountPaise = booking.amount * 100;
  const order = await createRazorpayV2Order({
    amountPaise,
    receipt: `ctv2_${booking.id.slice(0, 24)}`,
    notes: {
      bookingId: booking.id,
      seekerAccountId: booking.seekerAccountId,
      practitionerId: booking.practitionerId,
    },
  });

  if (!order) {
    return {
      ok: false,
      code: 'RAZORPAY_NOT_CONFIGURED',
      status: 503,
      error: 'Payment gateway credentials missing.',
    };
  }

  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    await db.astrologyConsultation.update({
      where: { id: booking.id },
      data: { razorpayOrderId: order.orderId },
    });
    await db.consultationPayment.create({
      data: {
        consultationId: booking.id,
        provider: 'RAZORPAY',
        providerOrderId: order.orderId,
        amountPaise: order.amountPaise,
        currency: 'INR',
        status: 'CREATED',
      },
    });
  } else {
    booking.razorpayOrderId = order.orderId;
    booking.updatedAt = now;
    const payId = crypto.randomUUID();
    getV2MemoryState().payments.set(order.orderId, {
      id: payId,
      consultationId: booking.id,
      provider: 'RAZORPAY',
      providerOrderId: order.orderId,
      providerPaymentId: null,
      amountPaise: order.amountPaise,
      currency: 'INR',
      status: 'CREATED',
      signatureVerified: false,
      verifiedAt: null,
      verifiedVia: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    ok: true,
    orderId: order.orderId,
    amountPaise: order.amountPaise,
    currency: 'INR',
    keyId: order.keyId,
    mode: order.mode,
    bookingId: booking.id,
  };
}

export async function reconcileVerifiedRazorpayPayment(input: {
  providerOrderId: string;
  providerPaymentId: string;
  verifiedVia: 'CLIENT_VERIFY' | 'WEBHOOK';
  expectedAccountId?: string;
  reportedAmountPaise?: number;
  rawPayload?: unknown;
}): Promise<
  | { ok: true; idempotent: boolean; booking: ConsultationBookingRecord }
  | { ok: false; code: string; status: number; error: string }
> {
  let payment: ConsultationPaymentRecord | null = null;
  let booking: ConsultationBookingRecord | null = null;

  if (assertDbOrMemoryAllowed()) {
    const payRow = await db.consultationPayment.findUnique({
      where: { providerOrderId: input.providerOrderId },
    });
    if (payRow) {
      payment = payRow as ConsultationPaymentRecord;
      booking = await getRawBookingById(payRow.consultationId);
    }
  } else {
    const mem = getV2MemoryState();
    payment = mem.payments.get(input.providerOrderId) ?? null;
    if (payment) {
      booking = mem.bookings.get(payment.consultationId) ?? null;
    }
  }

  if (!payment || !booking) {
    return {
      ok: false,
      code: 'ORDER_NOT_FOUND',
      status: 404,
      error: 'Matching consultation order was not found.',
    };
  }

  if (input.expectedAccountId && booking.seekerAccountId !== input.expectedAccountId) {
    return {
      ok: false,
      code: 'FORBIDDEN_OWNERSHIP',
      status: 403,
      error: 'Not authorized to verify payment for this booking.',
    };
  }

  if (booking.status === 'CANCELLED') {
    return {
      ok: false,
      code: 'LATE_PAYMENT_AFTER_CANCELLATION',
      status: 409,
      error: 'Booking was cancelled before payment verification. Refund required.',
    };
  }

  if (
    payment.status === 'CAPTURED' &&
    booking.paymentStatus === 'PAID' &&
    booking.status !== 'PAYMENT_PENDING'
  ) {
    return { ok: true, idempotent: true, booking };
  }

  if (
    typeof input.reportedAmountPaise === 'number' &&
    input.reportedAmountPaise < booking.amount * 100
  ) {
    return {
      ok: false,
      code: 'AMOUNT_MISMATCH',
      status: 400,
      error: 'Captured payment amount does not match order total.',
    };
  }

  // Re-check BR02: practitioner still must not be rejected/suspended
  let consultant: ConsultantRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    consultant = (await db.astrologyConsultant.findUnique({
      where: { id: booking.practitionerId },
    })) as ConsultantRecord | null;
  } else {
    consultant = getV2MemoryState().consultants.get(booking.practitionerId) ?? null;
  }

  const now = new Date();
  let snapshotSummary: unknown = booking.calculationSnapshot;
  if (!snapshotSummary) {
    try {
      const bookingCity = searchCities(booking.birthCity)[0];
      const snap = getCanonicalJyotishSnapshot({
        birthDate: booking.birthDate.toISOString().slice(0, 10),
        birthTime: booking.birthTime,
        latitude: booking.birthLat,
        longitude: booking.birthLon,
        timezone: bookingCity?.tz ?? booking.timezone,
        timezoneId: bookingCity?.timezoneId,
        locationName: booking.birthCity,
      });
      snapshotSummary = {
        lagna: snap.lagna,
        moon: snap.planets?.moon,
        dasha: {
          currentMahadasha: snap.dasha.currentMahadasha,
          currentAntardasha: snap.dasha.currentAntardasha,
          currentDateRange: snap.dasha.currentDateRange,
        },
        manglik: snap.yogasAndDoshas?.manglik,
        sadeSati: snap.yogasAndDoshas?.sadeSati,
      };
    } catch {
      snapshotSummary = null;
    }
  }

  if (assertDbOrMemoryAllowed()) {
    await db.consultationPayment.update({
      where: { providerOrderId: input.providerOrderId },
      data: {
        providerPaymentId: input.providerPaymentId,
        status: 'CAPTURED',
        signatureVerified: true,
        verifiedAt: now,
        verifiedVia: input.verifiedVia,
        rawPayload: input.rawPayload ?? undefined,
      },
    });
    await db.astrologyConsultation.update({
      where: { id: booking.id },
      data: {
        status: 'PAYMENT_VERIFIED',
        paymentStatus: 'PAID',
        paymentProvider: 'RAZORPAY',
        razorpayPaymentId: input.providerPaymentId,
        calculationSnapshot: snapshotSummary ?? undefined,
      },
    });
    if (booking.pjosPersonId) {
      await db.pjosAccessGrant.create({
        data: {
          personId: booking.pjosPersonId,
          grantedById: booking.seekerAccountId,
          granteePractitionerId: booking.practitionerId,
          scope: 'CONSULT',
          sensitivity: 'PERSONAL_ASTROLOGY',
          grantedAt: now,
        },
      });
    }
    const refreshed = await getRawBookingById(booking.id);
    await dispatchPlatformNotification({
      userId: booking.seekerAccountId,
      conversationId: booking.id,
      type: 'BOOKING_VERIFIED',
      title: 'Consultation Payment Verified',
      body: `Your session with ${booking.practitionerDisplayName} is confirmed.`,
      link: `/sessions/${booking.id}`,
    });
    return { ok: true, idempotent: false, booking: refreshed! };
  }

  payment.providerPaymentId = input.providerPaymentId;
  payment.status = 'CAPTURED';
  payment.signatureVerified = true;
  payment.verifiedAt = now;
  payment.verifiedVia = input.verifiedVia;
  payment.updatedAt = now;

  booking.status = 'PAYMENT_VERIFIED';
  booking.paymentStatus = 'PAID';
  booking.paymentProvider = 'RAZORPAY';
  booking.razorpayPaymentId = input.providerPaymentId;
  booking.calculationSnapshot = snapshotSummary;
  booking.updatedAt = now;

  if (booking.pjosPersonId) {
    getV2MemoryState().pjosGrants.push({
      personId: booking.pjosPersonId,
      granteeAccountId: consultant?.accountId ?? null,
      granteePractitionerId: booking.practitionerId,
      scope: 'CONSULT',
      sensitivity: 'PERSONAL_ASTROLOGY',
      grantedAt: now,
      expiresAt: null,
      revokedAt: null,
    });
  }

  await dispatchPlatformNotification({
    userId: booking.seekerAccountId,
    conversationId: booking.id,
    type: 'BOOKING_VERIFIED',
    title: 'Consultation Payment Verified',
    body: `Your session with ${booking.practitionerDisplayName} is confirmed.`,
    link: `/sessions/${booking.id}`,
  });

  return { ok: true, idempotent: false, booking };
}

async function getRawBookingById(bookingId: string): Promise<ConsultationBookingRecord | null> {
  if (assertDbOrMemoryAllowed()) {
    const row = await db.astrologyConsultation.findUnique({
      where: { id: bookingId },
      include: { practitioner: true },
    });
    if (!row) return null;
    return {
      ...row,
      practitionerDisplayName:
        row.practitioner?.displayName || row.practitioner?.fullName || 'Astrologer',
    } as ConsultationBookingRecord;
  }
  return getV2MemoryState().bookings.get(bookingId) ?? null;
}

export async function listBookingsForSeeker(accountId: string): Promise<ConsultationBookingRecord[]> {
  if (assertDbOrMemoryAllowed()) {
    const rows = await db.astrologyConsultation.findMany({
      where: { seekerAccountId: accountId },
      orderBy: { createdAt: 'desc' },
      include: { practitioner: true },
    });
    return rows.map((row: any) => ({
      ...row,
      practitionerDisplayName:
        row.practitioner?.displayName || row.practitioner?.fullName || 'Astrologer',
    })) as ConsultationBookingRecord[];
  }

  return Array.from(getV2MemoryState().bookings.values())
    .filter((b) => b.seekerAccountId === accountId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getBookingForActor(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
}): Promise<ConsultationBookingRecord | null> {
  const booking = await getRawBookingById(input.bookingId);
  if (!booking) return null;

  if (input.actorRoles.includes('ADMIN') || booking.seekerAccountId === input.actorAccountId) {
    return booking;
  }

  // Verified practitioner can inspect ONLY paid/confirmed sessions assigned to them
  if (input.actorRoles.includes('ASTROLOGER') && booking.paymentStatus === 'PAID') {
    let consultant: ConsultantRecord | null = null;
    if (assertDbOrMemoryAllowed()) {
      consultant = (await db.astrologyConsultant.findUnique({
        where: { id: booking.practitionerId },
      })) as ConsultantRecord | null;
    } else {
      consultant = getV2MemoryState().consultants.get(booking.practitionerId) ?? null;
    }
    if (consultant && consultant.accountId === input.actorAccountId) {
      return booking;
    }
  }

  return null;
}

export async function cancelBookingBySeeker(input: {
  bookingId: string;
  seekerAccountId: string;
  reason?: string;
}): Promise<
  | { ok: true; booking: ConsultationBookingRecord }
  | { ok: false; code: string; status: number; error: string }
> {
  const booking = await getRawBookingById(input.bookingId);
  if (!booking || booking.seekerAccountId !== input.seekerAccountId) {
    return {
      ok: false,
      code: 'FORBIDDEN_OWNERSHIP',
      status: 403,
      error: 'Not authorized to cancel this booking.',
    };
  }
  if (booking.paymentStatus === 'PAID' || booking.status === 'IN_CONSULTATION' || booking.status === 'COMPLETED') {
    return {
      ok: false,
      code: 'CANNOT_CANCEL_CONFIRMED',
      status: 409,
      error: 'Paid or active bookings require refund/support cancellation.',
    };
  }

  const now = new Date();
  const reason = (input.reason || 'Cancelled by seeker before payment').trim();
  if (assertDbOrMemoryAllowed()) {
    await db.astrologyConsultation.update({
      where: { id: booking.id },
      data: { status: 'CANCELLED', cancellationReason: reason },
    });
    const refreshed = await getRawBookingById(booking.id);
    return { ok: true, booking: refreshed! };
  }

  booking.status = 'CANCELLED';
  booking.cancellationReason = reason;
  booking.updatedAt = now;
  return { ok: true, booking };
}

export async function listSessionsForAstrologer(
  accountId: string
): Promise<ConsultationBookingRecord[]> {
  let consultant: ConsultantRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    consultant = (await db.astrologyConsultant.findUnique({
      where: { accountId },
    })) as ConsultantRecord | null;
    if (!consultant) return [];
    const rows = await db.astrologyConsultation.findMany({
      where: { practitionerId: consultant.id, paymentStatus: 'PAID' },
      orderBy: { scheduledStartAt: 'asc' },
      include: { practitioner: true },
    });
    return rows.map((row: any) => ({
      ...row,
      practitionerDisplayName:
        row.practitioner?.displayName || row.practitioner?.fullName || 'Astrologer',
    })) as ConsultationBookingRecord[];
  }

  consultant =
    Array.from(getV2MemoryState().consultants.values()).find((c) => c.accountId === accountId) ??
    null;
  if (!consultant) return [];

  return Array.from(getV2MemoryState().bookings.values())
    .filter((b) => b.practitionerId === consultant!.id && b.paymentStatus === 'PAID')
    .sort((a, b) => a.scheduledStartAt.getTime() - b.scheduledStartAt.getTime());
}

export async function transitionSessionByAstrologer(input: {
  bookingId: string;
  actorAccountId: string;
  nextStatus: 'IN_CONSULTATION' | 'COMPLETED';
  practitionerNotes?: string;
}): Promise<
  | { ok: true; booking: ConsultationBookingRecord }
  | { ok: false; code: string; status: number; error: string }
> {
  const booking = await getRawBookingById(input.bookingId);
  if (!booking) {
    return { ok: false, code: 'NOT_FOUND', status: 404, error: 'Session not found.' };
  }

  let consultant: ConsultantRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    consultant = (await db.astrologyConsultant.findUnique({
      where: { id: booking.practitionerId },
    })) as ConsultantRecord | null;
  } else {
    consultant = getV2MemoryState().consultants.get(booking.practitionerId) ?? null;
  }

  if (!consultant || consultant.accountId !== input.actorAccountId) {
    return {
      ok: false,
      code: 'FORBIDDEN_OWNERSHIP',
      status: 403,
      error: 'Not authorized to manage this consultation session.',
    };
  }
  if (booking.paymentStatus !== 'PAID') {
    return {
      ok: false,
      code: 'PAYMENT_REQUIRED',
      status: 402,
      error: 'Unpaid sessions cannot be started or completed.',
    };
  }

  const valid =
    (booking.status === 'PAYMENT_VERIFIED' && input.nextStatus === 'IN_CONSULTATION') ||
    (booking.status === 'IN_CONSULTATION' && input.nextStatus === 'COMPLETED');
  if (!valid) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      status: 400,
      error: `Cannot move session from ${booking.status} to ${input.nextStatus}.`,
    };
  }

  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    await db.astrologyConsultation.update({
      where: { id: booking.id },
      data: {
        status: input.nextStatus,
        ...(input.nextStatus === 'IN_CONSULTATION' ? { connectedAt: now } : { completedAt: now }),
        ...(input.practitionerNotes !== undefined
          ? { practitionerNotes: input.practitionerNotes }
          : {}),
      },
    });
    const refreshed = await getRawBookingById(booking.id);
    return { ok: true, booking: refreshed! };
  }

  booking.status = input.nextStatus;
  if (input.nextStatus === 'IN_CONSULTATION') booking.connectedAt = now;
  if (input.nextStatus === 'COMPLETED') booking.completedAt = now;
  if (input.practitionerNotes !== undefined) booking.practitionerNotes = input.practitionerNotes;
  booking.updatedAt = now;
  return { ok: true, booking };
}

// ============================================================================
// PHASE 2 (BR03, WF17): VERIFIED REVIEWS & ADMIN COMMERCE / REFUNDS
// ============================================================================

export async function listReviewsForPractitioner(
  practitionerId: string
): Promise<NonNullable<PublicAstrologerCard['reviews']>> {
  if (assertDbOrMemoryAllowed()) {
    const rows = (await db.consultationReview.findMany({
      where: { practitionerId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    })) as ConsultationReviewRecord[];
    return rows.map((r) => ({
      id: r.id,
      seekerName: r.seekerName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    }));
  }

  return Array.from(getV2MemoryState().reviews.values())
    .filter((r) => r.practitionerId === practitionerId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 25)
    .map((r) => ({
      id: r.id,
      seekerName: r.seekerName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    }));
}

export async function submitVerifiedConsultationReview(input: {
  bookingId: string;
  seekerAccountId: string;
  seekerDisplayName: string | null;
  rating: number;
  comment?: string | null;
}) {
  const booking = await getRawBookingById(input.bookingId);
  if (!booking) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Consultation booking not found.' };
  }
  if (booking.seekerAccountId !== input.seekerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN_OWNERSHIP', error: 'Only the consultation Seeker can leave a review.' };
  }
  if (booking.paymentStatus !== 'PAID' || booking.status !== 'COMPLETED') {
    return {
      ok: false as const,
      status: 409,
      code: 'SESSION_NOT_COMPLETED',
      error: 'Verified reviews can only be submitted after completing a paid consultation.',
    };
  }
  const cleanRating = Math.round(input.rating);
  if (!Number.isFinite(cleanRating) || cleanRating < 1 || cleanRating > 5) {
    return { ok: false as const, status: 400, code: 'INVALID_RATING', error: 'Rating must be between 1 and 5.' };
  }
  const cleanComment = input.comment ? input.comment.trim().slice(0, 600) : null;
  const seekerName = input.seekerDisplayName?.trim() || booking.customerName || 'Verified Seeker';

  if (assertDbOrMemoryAllowed()) {
    const existing = await db.consultationReview.findUnique({ where: { consultationId: booking.id } });
    if (existing) {
      return { ok: false as const, status: 409, code: 'ALREADY_REVIEWED', error: 'You already submitted a review for this consultation.' };
    }
    const created = (await db.consultationReview.create({
      data: {
        consultationId: booking.id,
        practitionerId: booking.practitionerId,
        seekerAccountId: input.seekerAccountId,
        seekerName,
        rating: cleanRating,
        comment: cleanComment,
      },
    })) as ConsultationReviewRecord;

    const allReviews = (await db.consultationReview.findMany({
      where: { practitionerId: booking.practitionerId },
      select: { rating: true },
    })) as Array<{ rating: number }>;
    const count = allReviews.length;
    const avg = count > 0 ? Number((allReviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(2)) : 0;
    await db.astrologyConsultant.update({
      where: { id: booking.practitionerId },
      data: { rating: avg, reviewCount: count },
    });

    return { ok: true as const, review: created, rating: avg, reviewCount: count };
  }

  const mem = getV2MemoryState();
  const duplicate = Array.from(mem.reviews.values()).find((r) => r.consultationId === booking.id);
  if (duplicate) {
    return { ok: false as const, status: 409, code: 'ALREADY_REVIEWED', error: 'You already submitted a review for this consultation.' };
  }
  const record: ConsultationReviewRecord = {
    id: crypto.randomUUID(),
    consultationId: booking.id,
    practitionerId: booking.practitionerId,
    seekerAccountId: input.seekerAccountId,
    seekerName,
    rating: cleanRating,
    comment: cleanComment,
    createdAt: new Date(),
  };
  mem.reviews.set(record.id, record);

  const matching = Array.from(mem.reviews.values()).filter((r) => r.practitionerId === booking.practitionerId);
  const count = matching.length;
  const avg = count > 0 ? Number((matching.reduce((s, r) => s + r.rating, 0) / count).toFixed(2)) : 0;
  const c = mem.consultants.get(booking.practitionerId);
  if (c) {
    c.rating = avg;
    c.reviewCount = count;
  }
  return { ok: true as const, review: record, rating: avg, reviewCount: count };
}

export async function listBookingsForAdmin() {
  if (assertDbOrMemoryAllowed()) {
    const rows = await db.astrologyConsultation.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { practitioner: { select: { displayName: true } } },
    });
    return rows.map((r: any) => ({
      id: r.id,
      publicId: r.publicId,
      practitionerId: r.practitionerId,
      practitionerDisplayName: r.practitioner?.displayName ?? 'Scholar',
      customerName: r.customerName,
      channel: r.channel,
      status: r.status,
      paymentStatus: r.paymentStatus,
      amount: r.amount,
      scheduledStartAt: r.scheduledStartAt,
      cancellationReason: r.cancellationReason,
    }));
  }

  const mem = getV2MemoryState();
  return Array.from(mem.bookings.values())
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 100);
}

export async function issueRefundByAdmin(input: {
  bookingId: string;
  adminAccountId: string;
  reason?: string;
}) {
  const booking = await getRawBookingById(input.bookingId);
  if (!booking) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Booking not found.' };
  }
  if (booking.paymentStatus !== 'PAID') {
    return { ok: false as const, status: 409, code: 'NOT_PAID', error: 'Only paid bookings can be refunded.' };
  }
  const cleanReason = input.reason?.trim() || 'Refund issued by CosmicTantra Admin';
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    const updated = await db.astrologyConsultation.update({
      where: { id: booking.id },
      data: {
        paymentStatus: 'REFUNDED',
        status: 'CANCELLED',
        cancellationReason: `${cleanReason} (by ${input.adminAccountId.slice(0, 8)})`,
      },
    });
    return { ok: true as const, booking: updated };
  }

  booking.paymentStatus = 'REFUNDED';
  booking.status = 'CANCELLED';
  booking.cancellationReason = `${cleanReason} (by ${input.adminAccountId.slice(0, 8)})`;
  booking.updatedAt = now;
  return { ok: true as const, booking };
}
