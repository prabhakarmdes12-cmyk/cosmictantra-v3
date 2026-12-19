import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { DEFAULT_CITY, searchCities } from '@/lib/cities';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { generateKundliV41Pdf } from '@/lib/kundli/v40/pipelineV3';
import {
  calculateMilan,
  milanContextFromSnapshot,
  milanInputFromSnapshot,
} from '@/lib/kundli/v42/milan/milanEngine';
import { countMilanPdfPages, generateMilanPdf } from '@/lib/kundli/v42/milan/milanPdf';
import { getAccountProfileById } from '@/server/auth/pjosRepo';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import { dispatchPlatformNotification } from '@/server/notifications/dispatcher';
import { createRazorpayV2Order, verifyRazorpayPaymentHmac } from '@/server/bookings/razorpayV2';
import {
  readPrivateVerificationFile,
  savePrivateVerificationFile,
} from '@/server/practitioners/privateStorage';
import type { PaidReportType, ReportOrderRecord, ReportProductRecord } from './types';

const DEFAULT_REPORT_PRODUCTS: Array<Omit<ReportProductRecord, 'createdAt'>> = [
  {
    id: 'prod-master-kundli-scholar',
    slug: 'master-janma-kundli',
    title: 'Master Janma Kundli Scholar Dossier',
    subtitle: 'Full D1–D60 Shodashavarga, Ashtakavarga & Vimshottari PDF',
    reportType: 'KUNDLI_MASTER',
    priceInr: 499,
    reportMode: 'SCHOLAR',
    localesSupported: ['en', 'hi', 'hi-en'],
    features: [
      'Deterministic Lahiri Sidereal calculations',
      'Shodashavarga D1–D60 divisional charts & tables',
      '120-year Vimshottari Mahadasha & Antardasha breakdown',
      'Downloadable server-signed Scholar PDF in EN, HI, or HI-EN',
    ],
    isActive: true,
  },
  {
    id: 'prod-annual-varshaphal',
    slug: 'annual-varshaphal-forecast',
    title: 'Annual Varshaphal & Dasha Forecast',
    subtitle: 'Comprehensive 12-month transit & period guidance PDF',
    reportType: 'VARSHAPHAL_ANNUAL',
    priceInr: 399,
    reportMode: 'PANDIT',
    localesSupported: ['en', 'hi', 'hi-en'],
    features: [
      'Personal active Mahadasha / Antardasha analysis',
      'Strength metrics & Shadbala indicators',
      'Key window cautions & grounded Vedic guidance',
    ],
    isActive: true,
  },
  {
    id: 'prod-vivah-milan-dossier',
    slug: 'vivah-milan-dossier',
    title: '36-Guna Ashtakoota Vivah Milan Dossier',
    subtitle: 'Full Partner Compatibility, Nadi & Bhakoot Dossier PDF',
    reportType: 'MILAN_DOSSIER',
    priceInr: 599,
    reportMode: 'SCHOLAR',
    localesSupported: ['en', 'hi', 'hi-en'],
    features: [
      'Complete 8-Koota (36-Guna) mathematical breakdown',
      'Classical Nadi & Bhakoot cancellation checks',
      'Side-by-side Navamsha (D9) & Manglik evaluation PDF',
    ],
    isActive: true,
  },
];

export async function ensureDefaultReportCatalog(): Promise<ReportProductRecord[]> {
  if (assertDbOrMemoryAllowed()) {
    const existing = (await db.reportProduct.findMany({ orderBy: { priceInr: 'asc' } })) as ReportProductRecord[];
    if (existing.length > 0) return existing;

    for (const p of DEFAULT_REPORT_PRODUCTS) {
      await db.reportProduct.upsert({
        where: { slug: p.slug },
        create: {
          id: p.id,
          slug: p.slug,
          title: p.title,
          subtitle: p.subtitle,
          reportType: p.reportType,
          priceInr: p.priceInr,
          reportMode: p.reportMode,
          localesSupported: p.localesSupported,
          features: p.features,
          isActive: p.isActive,
        },
        update: {},
      });
    }
    return (await db.reportProduct.findMany({ orderBy: { priceInr: 'asc' } })) as ReportProductRecord[];
  }

  const mem = getV2MemoryState();
  if (mem.reportProducts.size === 0) {
    const now = new Date();
    for (const p of DEFAULT_REPORT_PRODUCTS) {
      mem.reportProducts.set(p.id, { ...p, createdAt: now });
    }
  }
  return Array.from(mem.reportProducts.values()).sort((a, b) => a.priceInr - b.priceInr);
}

function resolveBirthCoords(input: {
  birthPlace?: string;
  latitude?: number;
  longitude?: number;
  timezone?: number;
  timezoneId?: string;
}) {
  let lat = input.latitude;
  let lon = input.longitude;
  let tz = input.timezone;
  let timezoneId = input.timezoneId?.trim() || undefined;
  let locationName = (input.birthPlace || '').trim();
  const hit = searchCities(locationName)[0];
  if (hit) {
    tz = tz ?? hit.tz ?? 5.5;
    if (!timezoneId && !Number.isFinite(input.timezone)) timezoneId = hit.timezoneId;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const matched = hit ?? DEFAULT_CITY;
    lat = matched.lat;
    lon = matched.lng;
    tz = tz ?? matched.tz ?? 5.5;
    timezoneId = timezoneId ?? (Number.isFinite(input.timezone) ? undefined : matched.timezoneId);
    locationName = locationName || `${matched.name}, ${matched.state}`;
  }
  return {
    latitude: lat as number,
    longitude: lon as number,
    timezone: Number.isFinite(tz) ? (tz as number) : 5.5,
    timezoneId,
    locationName: locationName || `${DEFAULT_CITY.name}, ${DEFAULT_CITY.state}`,
  };
}

export async function createReportOrder(input: {
  seekerAccountId: string;
  productSlugOrId: string;
  locale?: string;
  personId?: string | null;
  partnerPersonId?: string | null;
  subjectName?: string;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  partnerBirthDate?: string;
  partnerBirthTime?: string;
  partnerBirthPlace?: string;
}) {
  const catalog = await ensureDefaultReportCatalog();
  const product = catalog.find(
    (p) => (p.id === input.productSlugOrId || p.slug === input.productSlugOrId) && p.isActive
  );
  if (!product) {
    return { ok: false as const, status: 404, code: 'PRODUCT_NOT_FOUND', error: 'Report product not found.' };
  }

  let subjectName = (input.subjectName ?? '').trim();
  let birthDate = (input.birthDate ?? '').trim();
  let birthTime = (input.birthTime ?? '').trim();
  let birthPlace = (input.birthPlace ?? '').trim();
  let verifiedPersonId: string | null = null;
  let birthLat: number | undefined;
  let birthLon: number | undefined;

  if (input.personId) {
    const access = await getAccountProfileById(input.seekerAccountId, input.personId);
    if (!access.decision.allowed || !access.profile) {
      return { ok: false as const, status: 403, code: 'FORBIDDEN_PROFILE_ACCESS', error: 'Unauthorized birth profile.' };
    }
    verifiedPersonId = access.profile.id;
    subjectName = subjectName || access.profile.displayName;
    birthDate = birthDate || access.profile.birthDate || '';
    birthTime = birthTime || access.profile.birthTime || '';
    birthPlace = birthPlace || access.profile.birthPlace || '';
    birthLat = access.profile.birthLat ?? undefined;
    birthLon = access.profile.birthLon ?? undefined;
  }

  let partnerName = '';
  let partnerBirthDate = (input.partnerBirthDate ?? '').trim();
  let partnerBirthTime = (input.partnerBirthTime ?? '').trim();
  let partnerBirthPlace = (input.partnerBirthPlace ?? '').trim();
  let verifiedPartnerPersonId: string | null = null;

  if (input.partnerPersonId) {
    const pAccess = await getAccountProfileById(input.seekerAccountId, input.partnerPersonId);
    if (!pAccess.decision.allowed || !pAccess.profile) {
      return { ok: false as const, status: 403, code: 'FORBIDDEN_PROFILE_ACCESS', error: 'Unauthorized partner profile.' };
    }
    verifiedPartnerPersonId = pAccess.profile.id;
    partnerName = pAccess.profile.displayName;
    partnerBirthDate = partnerBirthDate || pAccess.profile.birthDate || '';
    partnerBirthTime = partnerBirthTime || pAccess.profile.birthTime || '';
    partnerBirthPlace = partnerBirthPlace || pAccess.profile.birthPlace || '';
  }

  if (!subjectName || !birthDate || !birthTime || !birthPlace) {
    return {
      ok: false as const,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'Subject name, birth date, birth time, and birth place are required.',
    };
  }
  if (product.reportType === 'MILAN_DOSSIER' && (!partnerBirthDate || !partnerBirthTime || !partnerBirthPlace)) {
    return {
      ok: false as const,
      status: 400,
      code: 'PARTNER_BIRTH_REQUIRED',
      error: 'Partner birth date, time, and place are required for the 36-Guna Milan Dossier.',
    };
  }

  const locale: 'en' | 'hi' | 'hi-en' =
    input.locale === 'hi' || input.locale === 'hi-en' ? input.locale : 'en';

  const primaryCoords = resolveBirthCoords({ birthPlace, latitude: birthLat, longitude: birthLon });
  const partnerCoords =
    product.reportType === 'MILAN_DOSSIER'
      ? resolveBirthCoords({ birthPlace: partnerBirthPlace })
      : null;

  const payload = {
    primary: {
      name: subjectName,
      birthDate,
      birthTime,
      latitude: primaryCoords.latitude,
      longitude: primaryCoords.longitude,
      utcOffsetHours: primaryCoords.timezone,
      timezoneId: primaryCoords.timezoneId,
      locationName: primaryCoords.locationName,
    },
    partner: partnerCoords
      ? {
          name: partnerName || 'Partner',
          birthDate: partnerBirthDate,
          birthTime: partnerBirthTime,
          latitude: partnerCoords.latitude,
          longitude: partnerCoords.longitude,
          utcOffsetHours: partnerCoords.timezone,
          timezoneId: partnerCoords.timezoneId,
          locationName: partnerCoords.locationName,
        }
      : null,
  };

  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    const order = (await db.reportOrder.create({
      data: {
        productId: product.id,
        seekerAccountId: input.seekerAccountId,
        personId: verifiedPersonId,
        partnerPersonId: verifiedPartnerPersonId,
        subjectName,
        birthPayloadJson: JSON.stringify(payload),
        locale,
        amountInr: product.priceInr,
        paymentStatus: 'PENDING',
        status: 'PAYMENT_PENDING',
      },
    })) as ReportOrderRecord;
    return { ok: true as const, order, product };
  }

  const order: ReportOrderRecord = {
    id: crypto.randomUUID(),
    productId: product.id,
    seekerAccountId: input.seekerAccountId,
    personId: verifiedPersonId,
    partnerPersonId: verifiedPartnerPersonId,
    subjectName,
    birthPayloadJson: JSON.stringify(payload),
    locale,
    amountInr: product.priceInr,
    paymentStatus: 'PENDING',
    status: 'PAYMENT_PENDING',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    storageKey: null,
    fileName: null,
    sha256: null,
    pageCount: null,
    errorMessage: null,
    retryCount: 0,
    paidAt: null,
    generatedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  getV2MemoryState().reportOrders.set(order.id, order);
  return { ok: true as const, order, product };
}

export async function createReportCheckoutOrder(input: { orderId: string; seekerAccountId: string }) {
  let order: ReportOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.reportOrder.findUnique({ where: { id: input.orderId } })) as ReportOrderRecord | null;
  } else {
    order = getV2MemoryState().reportOrders.get(input.orderId) ?? null;
  }
  if (!order) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Report order not found.' };
  if (order.seekerAccountId !== input.seekerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Unauthorized report order.' };
  }
  if (order.paymentStatus === 'PAID') {
    return { ok: false as const, status: 409, code: 'ALREADY_PAID', error: 'Order already paid.' };
  }

  const checkout = await createRazorpayV2Order({
    amountPaise: order.amountInr * 100,
    receipt: `rep_${order.id.slice(0, 18)}`,
    notes: { reportOrderId: order.id, productId: order.productId },
  });
  if (!checkout) {
    return { ok: false as const, status: 503, code: 'PAYMENT_CONFIG_MISSING', error: 'Razorpay not configured.' };
  }

  if (assertDbOrMemoryAllowed()) {
    await db.reportOrder.update({ where: { id: order.id }, data: { razorpayOrderId: checkout.orderId } });
  } else {
    order.razorpayOrderId = checkout.orderId;
    order.updatedAt = new Date();
  }
  return { ok: true as const, checkout };
}

async function generateReportPdfForOrder(order: ReportOrderRecord, product: ReportProductRecord): Promise<ReportOrderRecord> {
  const payload = JSON.parse(order.birthPayloadJson) as {
    primary: {
      name: string;
      birthDate: string;
      birthTime: string;
      latitude: number;
      longitude: number;
      utcOffsetHours: number;
      timezoneId?: string;
      locationName: string;
    };
    partner: {
      name: string;
      birthDate: string;
      birthTime: string;
      latitude: number;
      longitude: number;
      utcOffsetHours: number;
      timezoneId?: string;
      locationName: string;
    } | null;
  };

  try {
    let pdfBuffer: Buffer;
    let pageCount = 0;

    if (product.reportType === 'MILAN_DOSSIER' && payload.partner) {
      const brideSnap = getCanonicalJyotishSnapshot({
        birthDate: payload.primary.birthDate,
        birthTime: payload.primary.birthTime,
        latitude: payload.primary.latitude,
        longitude: payload.primary.longitude,
        timezone: payload.primary.utcOffsetHours,
        timezoneId: payload.primary.timezoneId,
        locationName: payload.primary.locationName,
      });
      const groomSnap = getCanonicalJyotishSnapshot({
        birthDate: payload.partner.birthDate,
        birthTime: payload.partner.birthTime,
        latitude: payload.partner.latitude,
        longitude: payload.partner.longitude,
        timezone: payload.partner.utcOffsetHours,
        timezoneId: payload.partner.timezoneId,
        locationName: payload.partner.locationName,
      });
      const calc = calculateMilan(
        milanInputFromSnapshot(brideSnap),
        milanInputFromSnapshot(groomSnap),
        {
          brideCtx: milanContextFromSnapshot(brideSnap),
          groomCtx: milanContextFromSnapshot(groomSnap),
        }
      );
      const pdfBytes = await generateMilanPdf(calc, { mode: 'SCHOLAR', locale: order.locale });
      pdfBuffer = Buffer.from(pdfBytes);
      pageCount = await countMilanPdfPages(pdfBytes);
    } else {
      const mode = product.reportMode === 'PANDIT' ? ('PANDIT' as const) : ('SCHOLAR' as const);
      const result = await generateKundliV41Pdf(
        {
          name: payload.primary.name,
          birthDate: payload.primary.birthDate,
          birthTime: payload.primary.birthTime,
          latitude: payload.primary.latitude,
          longitude: payload.primary.longitude,
          utcOffsetHours: payload.primary.utcOffsetHours,
          timezoneId: payload.primary.timezoneId,
          locationName: payload.primary.locationName,
          coordinateProvenance: 'MANUAL',
        },
        { mode, locale: order.locale }
      );
      if (!result.ok || !result.pdfBuffer) {
        throw new Error(result.errorCode || 'Kundli PDF generation returned empty buffer.');
      }
      pdfBuffer = Buffer.from(result.pdfBuffer);
      pageCount = result.metrics?.pageCount ?? 0;
    }

    const safeFileName = `CosmicTantra_${product.slug}_${order.subjectName.replace(/[^A-Za-z0-9]+/g, '_')}.pdf`;
    const saved = await savePrivateVerificationFile({
      consultantId: `report_${order.id}`,
      originalFileName: safeFileName,
      buffer: pdfBuffer,
    });
    const now = new Date();

    if (assertDbOrMemoryAllowed()) {
      return (await db.reportOrder.update({
        where: { id: order.id },
        data: {
          status: 'READY',
          storageKey: saved.storageKey,
          fileName: saved.safeName,
          sha256: saved.sha256,
          pageCount,
          errorMessage: null,
          generatedAt: now,
        },
      })) as ReportOrderRecord;
    }

    order.status = 'READY';
    order.storageKey = saved.storageKey;
    order.fileName = saved.safeName;
    order.sha256 = saved.sha256;
    order.pageCount = pageCount;
    order.errorMessage = null;
    order.generatedAt = now;
    order.updatedAt = now;
    return order;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'PDF generation failed.';
    if (assertDbOrMemoryAllowed()) {
      return (await db.reportOrder.update({
        where: { id: order.id },
        data: { status: 'FAILED', errorMessage: msg },
      })) as ReportOrderRecord;
    }
    order.status = 'FAILED';
    order.errorMessage = msg;
    order.updatedAt = new Date();
    return order;
  }
}

export async function verifyReportPayment(input: {
  seekerAccountId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  if (
    !verifyRazorpayPaymentHmac({
      orderId: input.razorpayOrderId,
      paymentId: input.razorpayPaymentId,
      signature: input.razorpaySignature,
    })
  ) {
    return { ok: false as const, status: 401, code: 'INVALID_PAYMENT_SIGNATURE', error: 'Invalid payment signature.' };
  }

  let order: ReportOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.reportOrder.findFirst({ where: { razorpayOrderId: input.razorpayOrderId } })) as ReportOrderRecord | null;
  } else {
    order =
      Array.from(getV2MemoryState().reportOrders.values()).find(
        (o) => o.razorpayOrderId === input.razorpayOrderId
      ) ?? null;
  }
  if (!order) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Report order not found.' };
  if (order.seekerAccountId !== input.seekerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Unauthorized report order.' };
  }
  if (order.paymentStatus === 'PAID' && order.status === 'READY') {
    return { ok: true as const, order, idempotent: true };
  }

  const catalog = await ensureDefaultReportCatalog();
  const product = catalog.find((p) => p.id === order!.productId);
  if (!product) {
    return { ok: false as const, status: 404, code: 'PRODUCT_NOT_FOUND', error: 'Product missing.' };
  }

  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    order = (await db.reportOrder.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        status: 'GENERATING',
        razorpayPaymentId: input.razorpayPaymentId,
        paidAt: now,
      },
    })) as ReportOrderRecord;
  } else {
    order.paymentStatus = 'PAID';
    order.status = 'GENERATING';
    order.razorpayPaymentId = input.razorpayPaymentId;
    order.paidAt = now;
    order.updatedAt = now;
  }

  const finalOrder = await generateReportPdfForOrder(order, product);
  if (finalOrder.status === 'READY') {
    await dispatchPlatformNotification({
      userId: order.seekerAccountId,
      conversationId: order.id,
      type: 'REPORT_READY',
      title: `${product.title} PDF Ready`,
      body: `Your ${finalOrder.pageCount || ''}p certified report is ready to download.`,
      link: '/reports',
    });
  }
  return { ok: true as const, order: finalOrder, idempotent: false };
}

export async function retryReportGeneration(input: { orderId: string; seekerAccountId: string }) {
  let order: ReportOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.reportOrder.findUnique({ where: { id: input.orderId } })) as ReportOrderRecord | null;
  } else {
    order = getV2MemoryState().reportOrders.get(input.orderId) ?? null;
  }
  if (!order) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Report order not found.' };
  if (order.seekerAccountId !== input.seekerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Unauthorized report order.' };
  }
  if (order.paymentStatus !== 'PAID') {
    return { ok: false as const, status: 409, code: 'PAYMENT_REQUIRED', error: 'Payment must be verified first.' };
  }

  const catalog = await ensureDefaultReportCatalog();
  const product = catalog.find((p) => p.id === order!.productId);
  if (!product) return { ok: false as const, status: 404, code: 'PRODUCT_NOT_FOUND', error: 'Product missing.' };

  if (assertDbOrMemoryAllowed()) {
    order = (await db.reportOrder.update({
      where: { id: order.id },
      data: { status: 'GENERATING', retryCount: { increment: 1 } },
    })) as ReportOrderRecord;
  } else {
    order.status = 'GENERATING';
    order.retryCount += 1;
    order.updatedAt = new Date();
  }

  const finalOrder = await generateReportPdfForOrder(order, product);
  return { ok: true as const, order: finalOrder };
}

export async function downloadReportPdf(input: {
  orderId: string;
  callerAccountId: string;
  callerRoles: readonly string[];
}) {
  let order: ReportOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.reportOrder.findUnique({ where: { id: input.orderId } })) as ReportOrderRecord | null;
  } else {
    order = getV2MemoryState().reportOrders.get(input.orderId) ?? null;
  }
  if (!order) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Report order not found.' };
  const isAdmin = input.callerRoles.includes('ADMIN');
  if (!isAdmin && order.seekerAccountId !== input.callerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Unauthorized report download.' };
  }
  if (order.paymentStatus !== 'PAID' || order.status !== 'READY' || !order.storageKey) {
    return {
      ok: false as const,
      status: 409,
      code: 'REPORT_NOT_READY',
      error: `Report cannot be downloaded (status: ${order.status}).`,
    };
  }
  const bytes = await readPrivateVerificationFile(order.storageKey);
  if (!bytes) return { ok: false as const, status: 404, code: 'FILE_MISSING', error: 'Report PDF missing.' };
  return { ok: true as const, order, bytes };
}

export async function listReportOrdersForSeeker(seekerAccountId: string) {
  const catalog = await ensureDefaultReportCatalog();
  const productMap = new Map(catalog.map((p) => [p.id, p]));
  let rows: ReportOrderRecord[];
  if (assertDbOrMemoryAllowed()) {
    rows = (await db.reportOrder.findMany({
      where: { seekerAccountId },
      orderBy: { createdAt: 'desc' },
    })) as ReportOrderRecord[];
  } else {
    rows = Array.from(getV2MemoryState().reportOrders.values())
      .filter((o) => o.seekerAccountId === seekerAccountId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  return rows.map((r) => ({ ...r, product: productMap.get(r.productId) ?? null }));
}
