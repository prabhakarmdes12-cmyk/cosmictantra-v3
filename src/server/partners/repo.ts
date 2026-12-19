import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { DEFAULT_CITY, searchCities } from '@/lib/cities';
import { getAccountProfileById } from '@/server/auth/pjosRepo';
import { grantAccountRole } from '@/server/auth/session';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import { dispatchPlatformNotification } from '@/server/notifications/dispatcher';
import { createRazorpayV2Order, verifyRazorpayPaymentHmac } from '@/server/bookings/razorpayV2';
import {
  deletePrivateVerificationFile,
  readPrivateVerificationFile,
  savePrivateVerificationFile,
  validateDocBuffer,
} from '@/server/practitioners/privateStorage';
import {
  ALLOWED_VERIFICATION_TRANSITIONS,
  type PractitionerVerificationStatus,
} from '@/server/practitioners/types';
import {
  PARTNER_DOC_TYPES,
  type PartnerDocRecord,
  type PartnerVerificationDocType,
  type PujaFulfillmentProofRecord,
  type PujaOrderRecord,
  type PujaServiceRecord,
  type SanitizedPartnerDoc,
  type SpiritualPartnerRecord,
} from './types';

const PLATFORM_COMMISSION_RATE = 0.15;

const ALLOWED_TEMPLE_IMAGES: readonly string[] = [
  '/images/darshan/kashi-vishwanath.jpg',
  '/images/darshan/ganga-aarti.jpg',
  '/images/darshan/mahakaleshwar.jpg',
  '/images/darshan/kedarnath.jpg',
  '/images/darshan/somnath.jpg',
  '/images/darshan/ram-mandir.jpg',
  '/images/darshan/kamakhya.jpg',
  '/images/darshan/baidyanath.jpg',
];

function sanitizeDoc(doc: PartnerDocRecord): SanitizedPartnerDoc {
  return {
    id: doc.id,
    partnerId: doc.partnerId,
    docType: doc.docType,
    originalFileName: doc.originalFileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    sha256: doc.sha256,
    reviewStatus: doc.reviewStatus,
    reviewNote: doc.reviewNote,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    downloadUrl: `/api/v2/partner/documents/${doc.id}`,
  };
}

function slugifyTemple(input: string, idSuffix: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'temple'}-${idSuffix.slice(0, 6)}`;
}

function sanitizeImageUrl(candidate?: unknown): string {
  if (typeof candidate === 'string' && ALLOWED_TEMPLE_IMAGES.includes(candidate.trim())) {
    return candidate.trim();
  }
  return '/images/darshan/kashi-vishwanath.jpg';
}

export async function getPartnerApplicationByAccount(accountId: string): Promise<{
  partner: SpiritualPartnerRecord | null;
  documents: SanitizedPartnerDoc[];
  services: PujaServiceRecord[];
}> {
  if (assertDbOrMemoryAllowed()) {
    const row = (await db.spiritualPartner.findUnique({
      where: { accountId },
      include: {
        documents: { orderBy: { createdAt: 'desc' } },
        services: { orderBy: { createdAt: 'desc' } },
      },
    })) as
      | (SpiritualPartnerRecord & {
          documents: PartnerDocRecord[];
          services: PujaServiceRecord[];
        })
      | null;
    if (!row) return { partner: null, documents: [], services: [] };
    return {
      partner: row,
      documents: row.documents.map(sanitizeDoc),
      services: row.services,
    };
  }

  const mem = getV2MemoryState();
  const partner = Array.from(mem.partners.values()).find((p) => p.accountId === accountId) ?? null;
  if (!partner) return { partner: null, documents: [], services: [] };
  const documents = Array.from(mem.partnerDocs.values())
    .filter((d) => d.partnerId === partner.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map(sanitizeDoc);
  const services = Array.from(mem.pujaServices.values())
    .filter((s) => s.partnerId === partner.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return { partner, documents, services };
}

export async function upsertPartnerApplicationDraft(input: {
  accountId: string;
  phone: string;
  patch: {
    templeName?: string;
    deity?: string;
    tradition?: string;
    city?: string;
    state?: string;
    trustRegNumber?: string;
    priestName?: string;
    email?: string;
    description?: string;
    imageUrl?: string;
  };
}): Promise<{ ok: true; partner: SpiritualPartnerRecord } | { ok: false; code: string; error: string }> {
  const existing = (await getPartnerApplicationByAccount(input.accountId)).partner;
  const now = new Date();

  if (existing && (existing.verificationStatus === 'SUBMITTED' || existing.verificationStatus === 'UNDER_REVIEW')) {
    return {
      ok: false,
      code: 'APPLICATION_LOCKED',
      error: `Temple application is ${existing.verificationStatus} and locked during Admin review.`,
    };
  }

  const id = existing?.id ?? crypto.randomUUID();
  const templeName = (input.patch.templeName ?? existing?.templeName ?? '').trim();
  const deity = (input.patch.deity ?? existing?.deity ?? '').trim();
  const city = (input.patch.city ?? existing?.city ?? '').trim();
  const state = (input.patch.state ?? existing?.state ?? '').trim();
  const priestName = (input.patch.priestName ?? existing?.priestName ?? '').trim();
  const tradition = input.patch.tradition !== undefined ? input.patch.tradition.trim() || null : existing?.tradition ?? null;
  const trustRegNumber =
    input.patch.trustRegNumber !== undefined
      ? input.patch.trustRegNumber.trim() || null
      : existing?.trustRegNumber ?? null;
  const email = input.patch.email !== undefined ? input.patch.email.trim() || null : existing?.email ?? null;
  const description =
    input.patch.description !== undefined
      ? input.patch.description.trim() || null
      : existing?.description ?? null;
  const imageUrl =
    input.patch.imageUrl !== undefined
      ? sanitizeImageUrl(input.patch.imageUrl)
      : existing?.imageUrl ?? '/images/darshan/kashi-vishwanath.jpg';

  if (assertDbOrMemoryAllowed()) {
    if (existing) {
      const updated = (await db.spiritualPartner.update({
        where: { id: existing.id },
        data: {
          templeName,
          deity,
          tradition,
          city,
          state,
          trustRegNumber,
          priestName,
          email,
          description,
          imageUrl,
        },
      })) as SpiritualPartnerRecord;
      return { ok: true, partner: updated };
    }
    const created = (await db.spiritualPartner.create({
      data: {
        id,
        accountId: input.accountId,
        templeName,
        slug: slugifyTemple(templeName || 'temple', id),
        deity,
        tradition,
        city,
        state,
        trustRegNumber,
        priestName,
        phone: input.phone,
        email,
        description,
        imageUrl,
        verificationStatus: 'DRAFT',
        isVerified: false,
        isActive: false,
      },
    })) as SpiritualPartnerRecord;
    return { ok: true, partner: created };
  }

  const mem = getV2MemoryState();
  const record: SpiritualPartnerRecord = existing
    ? {
        ...existing,
        templeName,
        deity,
        tradition,
        city,
        state,
        trustRegNumber,
        priestName,
        email,
        description,
        imageUrl,
        updatedAt: now,
      }
    : {
        id,
        accountId: input.accountId,
        templeName,
        slug: slugifyTemple(templeName || 'temple', id),
        deity,
        tradition,
        city,
        state,
        trustRegNumber,
        priestName,
        phone: input.phone,
        email,
        description,
        imageUrl,
        verificationStatus: 'DRAFT',
        isVerified: false,
        isActive: false,
        rejectionReason: null,
        verifiedByAccountId: null,
        verifiedAt: null,
        bankAccountHolder: null,
        bankIfsc: null,
        bankAccountLast4: null,
        upiId: null,
        createdAt: now,
        updatedAt: now,
      };
  mem.partners.set(record.id, record);
  return { ok: true, partner: record };
}

export async function uploadPartnerDocument(input: {
  accountId: string;
  phone: string;
  docType: PartnerVerificationDocType;
  originalFileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ ok: true; document: SanitizedPartnerDoc } | { ok: false; code: string; error: string }> {
  if (!PARTNER_DOC_TYPES.includes(input.docType)) {
    return { ok: false, code: 'INVALID_DOC_TYPE', error: 'Invalid partner verification document type.' };
  }
  const fileError = validateDocBuffer(input.mimeType, input.buffer);
  if (fileError) return { ok: false, code: 'INVALID_FILE', error: fileError };

  let { partner } = await getPartnerApplicationByAccount(input.accountId);
  if (!partner) {
    const created = await upsertPartnerApplicationDraft({
      accountId: input.accountId,
      phone: input.phone,
      patch: {},
    });
    if (!created.ok) return created;
    partner = created.partner;
  }

  if (
    partner.verificationStatus === 'APPROVED' ||
    partner.verificationStatus === 'SUBMITTED' ||
    partner.verificationStatus === 'UNDER_REVIEW' ||
    partner.verificationStatus === 'SUSPENDED'
  ) {
    return {
      ok: false,
      code: 'APPLICATION_LOCKED',
      error: `Documents cannot be modified while status is ${partner.verificationStatus}.`,
    };
  }

  const saved = await savePrivateVerificationFile({
    consultantId: `partner_${partner.id}`,
    originalFileName: input.originalFileName,
    buffer: input.buffer,
  });

  if (assertDbOrMemoryAllowed()) {
    const doc = (await db.partnerVerificationDocument.create({
      data: {
        partnerId: partner.id,
        docType: input.docType,
        originalFileName: saved.safeName,
        mimeType: input.mimeType,
        sizeBytes: input.buffer.byteLength,
        storageKey: saved.storageKey,
        sha256: saved.sha256,
        uploadedByAccountId: input.accountId,
        reviewStatus: 'PENDING',
      },
    })) as PartnerDocRecord;
    return { ok: true, document: sanitizeDoc(doc) };
  }

  const doc: PartnerDocRecord = {
    id: crypto.randomUUID(),
    partnerId: partner.id,
    docType: input.docType,
    originalFileName: saved.safeName,
    mimeType: input.mimeType,
    sizeBytes: input.buffer.byteLength,
    storageKey: saved.storageKey,
    sha256: saved.sha256,
    uploadedByAccountId: input.accountId,
    reviewStatus: 'PENDING',
    reviewNote: null,
    createdAt: new Date(),
  };
  getV2MemoryState().partnerDocs.set(doc.id, doc);
  return { ok: true, document: sanitizeDoc(doc) };
}

export async function removePartnerDocument(input: {
  accountId: string;
  docId: string;
}): Promise<{ ok: true } | { ok: false; code: string; error: string }> {
  const { partner } = await getPartnerApplicationByAccount(input.accountId);
  if (!partner) {
    return { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Not authorized to modify this document.' };
  }
  if (
    partner.verificationStatus !== 'DRAFT' &&
    partner.verificationStatus !== 'NEEDS_INFO' &&
    partner.verificationStatus !== 'REJECTED'
  ) {
    return { ok: false, code: 'APPLICATION_LOCKED', error: 'Cannot delete documents during or after approval.' };
  }

  if (assertDbOrMemoryAllowed()) {
    const doc = (await db.partnerVerificationDocument.findUnique({ where: { id: input.docId } })) as PartnerDocRecord | null;
    if (!doc || doc.partnerId !== partner.id) {
      return { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Document not found or unauthorized.' };
    }
    await db.partnerVerificationDocument.delete({ where: { id: doc.id } });
    await deletePrivateVerificationFile(doc.storageKey);
    return { ok: true };
  }

  const mem = getV2MemoryState();
  const doc = mem.partnerDocs.get(input.docId);
  if (!doc || doc.partnerId !== partner.id) {
    return { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Document not found or unauthorized.' };
  }
  mem.partnerDocs.delete(doc.id);
  await deletePrivateVerificationFile(doc.storageKey);
  return { ok: true };
}

export async function readPartnerDocumentFile(input: {
  docId: string;
  callerAccountId: string;
  callerRoles: readonly string[];
}) {
  let doc: (PartnerDocRecord & { partner?: SpiritualPartnerRecord | null }) | null = null;
  if (assertDbOrMemoryAllowed()) {
    doc = (await db.partnerVerificationDocument.findUnique({
      where: { id: input.docId },
      include: { partner: true },
    })) as (PartnerDocRecord & { partner?: SpiritualPartnerRecord | null }) | null;
  } else {
    const mem = getV2MemoryState();
    const raw = mem.partnerDocs.get(input.docId);
    if (raw) {
      doc = { ...raw, partner: mem.partners.get(raw.partnerId) ?? null };
    }
  }

  if (!doc) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Document not found.' };
  const isAdmin =
    input.callerRoles.includes('ADMIN') || input.callerRoles.includes('SUPPORT_OPERATOR');
  const isOwner = doc.uploadedByAccountId === input.callerAccountId || doc.partner?.accountId === input.callerAccountId;
  if (!isAdmin && !isOwner) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN_DOCUMENT_ACCESS', error: 'Forbidden.' };
  }

  const bytes = await readPrivateVerificationFile(doc.storageKey);
  if (!bytes) return { ok: false as const, status: 404, code: 'FILE_MISSING', error: 'File unavailable.' };
  return { ok: true as const, doc, bytes };
}

export async function submitPartnerApplication(accountId: string): Promise<
  | { ok: true; partner: SpiritualPartnerRecord }
  | { ok: false; code: string; error: string }
> {
  const { partner, documents } = await getPartnerApplicationByAccount(accountId);
  if (!partner) {
    return { ok: false, code: 'NOT_FOUND', error: 'Create your temple profile first.' };
  }
  if (!partner.templeName || !partner.deity || !partner.city || !partner.state || !partner.priestName) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Temple name, primary deity, city, state, and head priest name are required.',
    };
  }
  if (documents.length === 0) {
    return {
      ok: false,
      code: 'DOCUMENTS_REQUIRED',
      error: 'Upload at least one trust registration or temple authorization document before submitting.',
    };
  }
  if (partner.verificationStatus === 'APPROVED' || partner.verificationStatus === 'SUBMITTED') {
    return { ok: false, code: 'ALREADY_SUBMITTED', error: `Application is already ${partner.verificationStatus}.` };
  }

  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.spiritualPartner.update({
      where: { id: partner.id },
      data: { verificationStatus: 'SUBMITTED', rejectionReason: null },
    })) as SpiritualPartnerRecord;
    return { ok: true, partner: updated };
  }

  partner.verificationStatus = 'SUBMITTED';
  partner.rejectionReason = null;
  partner.updatedAt = new Date();
  return { ok: true, partner };
}

export async function listPartnerApplicationsForAdmin(statusFilter?: string) {
  if (assertDbOrMemoryAllowed()) {
    const rows = (await db.spiritualPartner.findMany({
      where: statusFilter ? { verificationStatus: statusFilter } : undefined,
      orderBy: { updatedAt: 'desc' },
      include: {
        documents: { orderBy: { createdAt: 'desc' } },
        services: true,
      },
    })) as Array<
      SpiritualPartnerRecord & {
        documents: PartnerDocRecord[];
        services: PujaServiceRecord[];
      }
    >;
    return rows.map((r) => ({
      partner: r,
      documents: r.documents.map(sanitizeDoc),
      services: r.services,
    }));
  }

  const mem = getV2MemoryState();
  return Array.from(mem.partners.values())
    .filter((p) => (!statusFilter ? true : p.verificationStatus === statusFilter))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .map((p) => ({
      partner: p,
      documents: Array.from(mem.partnerDocs.values())
        .filter((d) => d.partnerId === p.id)
        .map(sanitizeDoc),
      services: Array.from(mem.pujaServices.values()).filter((s) => s.partnerId === p.id),
    }));
}

export async function transitionPartnerVerificationStatus(input: {
  partnerId: string;
  actorAccountId: string;
  targetStatus: PractitionerVerificationStatus;
  reason?: string;
}): Promise<{ ok: true; partner: SpiritualPartnerRecord } | { ok: false; code: string; error: string }> {
  const reason = (input.reason ?? '').trim();
  if (
    (input.targetStatus === 'REJECTED' ||
      input.targetStatus === 'NEEDS_INFO' ||
      input.targetStatus === 'SUSPENDED') &&
    reason.length < 3
  ) {
    return {
      ok: false,
      code: 'REASON_REQUIRED',
      error: `Reason (minimum 3 characters) required for ${input.targetStatus}.`,
    };
  }

  let partner: SpiritualPartnerRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    partner = (await db.spiritualPartner.findUnique({ where: { id: input.partnerId } })) as SpiritualPartnerRecord | null;
  } else {
    partner = getV2MemoryState().partners.get(input.partnerId) ?? null;
  }
  if (!partner) return { ok: false, code: 'NOT_FOUND', error: 'Temple partner not found.' };

  const allowed = ALLOWED_VERIFICATION_TRANSITIONS[partner.verificationStatus] ?? [];
  if (!allowed.includes(input.targetStatus)) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      error: `Cannot transition temple from ${partner.verificationStatus} to ${input.targetStatus}.`,
    };
  }

  const isApproved = input.targetStatus === 'APPROVED';
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.spiritualPartner.update({
      where: { id: partner.id },
      data: {
        verificationStatus: input.targetStatus,
        isVerified: isApproved,
        isActive: isApproved,
        verifiedByAccountId: isApproved ? input.actorAccountId : partner.verifiedByAccountId,
        verifiedAt: isApproved ? now : partner.verifiedAt,
        rejectionReason:
          input.targetStatus === 'REJECTED' ||
          input.targetStatus === 'NEEDS_INFO' ||
          input.targetStatus === 'SUSPENDED'
            ? reason
            : null,
      },
    })) as SpiritualPartnerRecord;
    if (isApproved) {
      await grantAccountRole({ accountId: partner.accountId, role: 'PARTNER', grantedBy: input.actorAccountId });
      await dispatchPlatformNotification({
        userId: partner.accountId,
        conversationId: partner.id,
        type: 'PARTNER_VERIFIED',
        title: 'Temple Partner Verification Approved',
        body: `${partner.templeName} is now approved to publish Puja rituals.`,
        link: '/partner/dashboard',
      });
    }
    return { ok: true, partner: updated };
  }

  partner.verificationStatus = input.targetStatus;
  partner.isVerified = isApproved;
  partner.isActive = isApproved;
  partner.verifiedByAccountId = isApproved ? input.actorAccountId : partner.verifiedByAccountId;
  partner.verifiedAt = isApproved ? now : partner.verifiedAt;
  partner.rejectionReason =
    input.targetStatus === 'REJECTED' ||
    input.targetStatus === 'NEEDS_INFO' ||
    input.targetStatus === 'SUSPENDED'
      ? reason
      : null;
  partner.updatedAt = now;
  if (isApproved) {
    await grantAccountRole({ accountId: partner.accountId, role: 'PARTNER', grantedBy: input.actorAccountId });
    await dispatchPlatformNotification({
      userId: partner.accountId,
      conversationId: partner.id,
      type: 'PARTNER_VERIFIED',
      title: 'Temple Partner Verification Approved',
      body: `${partner.templeName} is now approved to publish Puja rituals.`,
      link: '/partner/dashboard',
    });
  }
  return { ok: true, partner };
}

export async function createPujaServiceForPartner(input: {
  accountId: string;
  title: string;
  deity: string;
  category?: string;
  tithiRule?: string;
  durationLabel?: string;
  priceInr: number;
  includedSamagri?: boolean;
  prasadShippingIncluded?: boolean;
  description?: string;
}): Promise<{ ok: true; service: PujaServiceRecord } | { ok: false; status: number; code: string; error: string }> {
  const { partner } = await getPartnerApplicationByAccount(input.accountId);
  if (!partner) {
    return { ok: false, status: 404, code: 'PARTNER_NOT_FOUND', error: 'Complete temple registration first.' };
  }
  if (partner.verificationStatus !== 'APPROVED' || !partner.isVerified || !partner.isActive) {
    return {
      ok: false,
      status: 403,
      code: 'PARTNER_NOT_APPROVED',
      error: 'Only Admin-approved active temples can publish Puja services.',
    };
  }

  const title = input.title.trim();
  const deity = input.deity.trim() || partner.deity;
  const priceInr = Math.round(Number(input.priceInr));
  if (title.length < 3 || !Number.isFinite(priceInr) || priceInr < 101 || priceInr > 101000) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'Provide a valid Puja title and price between ₹101 and ₹1,01,000.',
    };
  }

  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    const service = (await db.pujaService.create({
      data: {
        partnerId: partner.id,
        title,
        deity,
        category: input.category?.trim() || 'Sankalpa Puja',
        tithiRule: input.tithiRule?.trim() || 'Daily',
        durationLabel: input.durationLabel?.trim() || '45 mins',
        priceInr,
        includedSamagri: input.includedSamagri ?? true,
        prasadShippingIncluded: input.prasadShippingIncluded ?? false,
        description: input.description?.trim() || null,
        isActive: true,
      },
    })) as PujaServiceRecord;
    return { ok: true, service };
  }

  const service: PujaServiceRecord = {
    id: crypto.randomUUID(),
    partnerId: partner.id,
    title,
    deity,
    category: input.category?.trim() || 'Sankalpa Puja',
    tithiRule: input.tithiRule?.trim() || 'Daily',
    durationLabel: input.durationLabel?.trim() || '45 mins',
    priceInr,
    includedSamagri: input.includedSamagri ?? true,
    prasadShippingIncluded: input.prasadShippingIncluded ?? false,
    description: input.description?.trim() || null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  getV2MemoryState().pujaServices.set(service.id, service);
  return { ok: true, service };
}

export async function togglePujaServiceActive(input: {
  accountId: string;
  serviceId: string;
  isActive: boolean;
}) {
  const { partner } = await getPartnerApplicationByAccount(input.accountId);
  if (!partner) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Partner profile required.' };
  }
  if (assertDbOrMemoryAllowed()) {
    const svc = (await db.pujaService.findUnique({ where: { id: input.serviceId } })) as PujaServiceRecord | null;
    if (!svc || svc.partnerId !== partner.id) {
      return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Service not found.' };
    }
    const updated = (await db.pujaService.update({
      where: { id: svc.id },
      data: { isActive: input.isActive },
    })) as PujaServiceRecord;
    return { ok: true as const, service: updated };
  }
  const svc = getV2MemoryState().pujaServices.get(input.serviceId);
  if (!svc || svc.partnerId !== partner.id) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Service not found.' };
  }
  svc.isActive = input.isActive;
  svc.updatedAt = new Date();
  return { ok: true as const, service: svc };
}

export async function listApprovedTemplesPublic(filters?: { q?: string; deity?: string }) {
  let partners: Array<SpiritualPartnerRecord & { services: PujaServiceRecord[] }>;
  if (assertDbOrMemoryAllowed()) {
    partners = (await db.spiritualPartner.findMany({
      where: { verificationStatus: 'APPROVED', isVerified: true, isActive: true },
      orderBy: { verifiedAt: 'desc' },
      include: { services: { where: { isActive: true }, orderBy: { priceInr: 'asc' } } },
    })) as Array<SpiritualPartnerRecord & { services: PujaServiceRecord[] }>;
  } else {
    const mem = getV2MemoryState();
    partners = Array.from(mem.partners.values())
      .filter((p) => p.verificationStatus === 'APPROVED' && p.isVerified && p.isActive)
      .sort((a, b) => (b.verifiedAt?.getTime() ?? 0) - (a.verifiedAt?.getTime() ?? 0))
      .map((p) => ({
        ...p,
        services: Array.from(mem.pujaServices.values())
          .filter((s) => s.partnerId === p.id && s.isActive)
          .sort((a, b) => a.priceInr - b.priceInr),
      }));
  }

  const q = filters?.q?.trim().toLowerCase() ?? '';
  const deity = filters?.deity?.trim().toLowerCase() ?? '';

  return partners
    .filter((p) => {
      if (q) {
        const hay = `${p.templeName} ${p.deity} ${p.city} ${p.state} ${p.tradition ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (deity && !p.deity.toLowerCase().includes(deity)) return false;
      return true;
    })
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      templeName: p.templeName,
      deity: p.deity,
      tradition: p.tradition,
      city: p.city,
      state: p.state,
      priestName: p.priestName,
      description: p.description,
      imageUrl: p.imageUrl,
      isVerified: true as const,
      services: p.services,
    }));
}

export async function getApprovedTempleDetailPublic(idOrSlug: string) {
  const all = await listApprovedTemplesPublic();
  return all.find((t) => t.id === idOrSlug || t.slug === idOrSlug) ?? null;
}

export async function createPujaOrder(input: {
  seekerAccountId: string;
  partnerId: string;
  serviceId: string;
  pjosPersonId?: string | null;
  devoteeName?: string;
  gotra?: string | null;
  birthNakshatra?: string | null;
  birthRashi?: string | null;
  sankalpaIntention: string;
  preferredDate: string;
  prasadAddress?: string | null;
}) {
  // BR13 Guard: strictly enforce APPROVED active temple + active service
  const temple = await getApprovedTempleDetailPublic(input.partnerId);
  if (!temple) {
    return {
      ok: false as const,
      status: 403,
      code: 'PARTNER_NOT_APPROVED',
      error: 'Sankalpa bookings are permitted only with Admin-verified active temples.',
    };
  }
  const service = temple.services.find((s) => s.id === input.serviceId && s.isActive);
  if (!service) {
    return { ok: false as const, status: 404, code: 'SERVICE_NOT_FOUND', error: 'Selected Puja service is unavailable.' };
  }

  let devoteeName = (input.devoteeName ?? '').trim();
  let birthNakshatra = input.birthNakshatra?.trim() || null;
  let birthRashi = input.birthRashi?.trim() || null;
  let verifiedPersonId: string | null = null;

  if (input.pjosPersonId) {
    const access = await getAccountProfileById(input.seekerAccountId, input.pjosPersonId);
    if (!access.decision.allowed || !access.profile) {
      return {
        ok: false as const,
        status: 403,
        code: 'FORBIDDEN_PROFILE_ACCESS',
        error: 'Not authorized to attach requested birth profile.',
      };
    }
    verifiedPersonId = access.profile.id;
    devoteeName = devoteeName || access.profile.displayName;
    if (access.profile.birthDate && access.profile.birthTime && access.profile.birthPlace) {
      let lat = access.profile.birthLat ?? DEFAULT_CITY.lat;
      let lon = access.profile.birthLon ?? DEFAULT_CITY.lng;
      let tz = DEFAULT_CITY.tz ?? 5.5;
      let timezoneId: string | undefined;
      const hit = searchCities(access.profile.birthPlace)[0];
      if (hit) {
        timezoneId = hit.timezoneId;
        tz = hit.tz ?? tz;
        if (access.profile.birthLat == null || access.profile.birthLon == null) {
          lat = hit.lat;
          lon = hit.lng;
        }
      }
      const snap = getCanonicalJyotishSnapshot({
        birthDate: access.profile.birthDate,
        birthTime: access.profile.birthTime,
        latitude: lat,
        longitude: lon,
        timezone: tz,
        timezoneId,
        locationName: access.profile.birthPlace,
      });
      const moon = (snap.planetsArray ?? []).find((p: { name?: string }) => p.name === 'Moon');
      birthNakshatra =
        birthNakshatra ||
        (typeof moon?.nakshatra === 'string' ? moon.nakshatra : snap.birthPanchang?.nakshatra?.name ?? null);
      birthRashi = birthRashi || (moon?.rashiName ? String(moon.rashiName) : null);
    }
  }

  const intention = input.sankalpaIntention.trim();
  if (devoteeName.length < 2 || intention.length < 3) {
    return {
      ok: false as const,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'Devotee name and Sankalpa prayer intention are required.',
    };
  }

  // Server-authoritative pricing
  const amountInr = service.priceInr;
  const platformFeeInr = Math.round(amountInr * PLATFORM_COMMISSION_RATE);
  const partnerNetInr = amountInr - platformFeeInr;
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    const order = (await db.pujaOrder.create({
      data: {
        partnerId: temple.id,
        serviceId: service.id,
        seekerAccountId: input.seekerAccountId,
        pjosPersonId: verifiedPersonId,
        devoteeName,
        gotra: input.gotra?.trim() || null,
        birthNakshatra,
        birthRashi,
        sankalpaIntention: intention,
        preferredDate: input.preferredDate || now.toISOString().slice(0, 10),
        prasadAddress: input.prasadAddress?.trim() || null,
        amountInr,
        platformFeeInr,
        partnerNetInr,
        paymentStatus: 'PENDING',
        status: 'PAYMENT_PENDING',
      },
    })) as PujaOrderRecord;
    return { ok: true as const, order };
  }

  const order: PujaOrderRecord = {
    id: crypto.randomUUID(),
    partnerId: temple.id,
    serviceId: service.id,
    seekerAccountId: input.seekerAccountId,
    pjosPersonId: verifiedPersonId,
    devoteeName,
    gotra: input.gotra?.trim() || null,
    birthNakshatra,
    birthRashi,
    sankalpaIntention: intention,
    preferredDate: input.preferredDate || now.toISOString().slice(0, 10),
    prasadAddress: input.prasadAddress?.trim() || null,
    amountInr,
    platformFeeInr,
    partnerNetInr,
    paymentStatus: 'PENDING',
    status: 'PAYMENT_PENDING',
    razorpayOrderId: null,
    razorpayPaymentId: null,
    paidAt: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  getV2MemoryState().pujaOrders.set(order.id, order);
  return { ok: true as const, order };
}

export async function createPujaCheckoutOrder(input: { orderId: string; seekerAccountId: string }) {
  let order: PujaOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.pujaOrder.findUnique({ where: { id: input.orderId } })) as PujaOrderRecord | null;
  } else {
    order = getV2MemoryState().pujaOrders.get(input.orderId) ?? null;
  }
  if (!order) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Puja order not found.' };
  if (order.seekerAccountId !== input.seekerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Not authorized for this order.' };
  }
  if (order.paymentStatus === 'PAID') {
    return { ok: false as const, status: 409, code: 'ALREADY_PAID', error: 'Order already paid.' };
  }

  const created = await createRazorpayV2Order({
    amountPaise: order.amountInr * 100,
    receipt: `puja_${order.id.slice(0, 18)}`,
    notes: { pujaOrderId: order.id, partnerId: order.partnerId },
  });
  if (!created) {
    return { ok: false as const, status: 503, code: 'PAYMENT_CONFIG_MISSING', error: 'Razorpay not configured.' };
  }

  if (assertDbOrMemoryAllowed()) {
    await db.pujaOrder.update({
      where: { id: order.id },
      data: { razorpayOrderId: created.orderId },
    });
  } else {
    order.razorpayOrderId = created.orderId;
    order.updatedAt = new Date();
  }
  return { ok: true as const, checkout: created };
}

export async function verifyPujaPayment(input: {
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

  let order: PujaOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.pujaOrder.findFirst({ where: { razorpayOrderId: input.razorpayOrderId } })) as PujaOrderRecord | null;
  } else {
    order =
      Array.from(getV2MemoryState().pujaOrders.values()).find(
        (o) => o.razorpayOrderId === input.razorpayOrderId
      ) ?? null;
  }
  if (!order) return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Puja order not found.' };
  if (order.seekerAccountId !== input.seekerAccountId) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Not authorized.' };
  }
  if (order.paymentStatus === 'PAID') {
    return { ok: true as const, order, idempotent: true };
  }

  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.pujaOrder.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        status: 'PAYMENT_VERIFIED',
        razorpayPaymentId: input.razorpayPaymentId,
        paidAt: now,
      },
    })) as PujaOrderRecord;
    await dispatchPlatformNotification({
      userId: order.seekerAccountId,
      conversationId: order.id,
      type: 'PUJA_PAYMENT_VERIFIED',
      title: 'Temple Sankalpa Payment Confirmed',
      body: `Your Sankalpa for ${order.devoteeName} is queued with the temple priest.`,
      link: '/bookings',
    });
    return { ok: true as const, order: updated, idempotent: false };
  }

  order.paymentStatus = 'PAID';
  order.status = 'PAYMENT_VERIFIED';
  order.razorpayPaymentId = input.razorpayPaymentId;
  order.paidAt = now;
  order.updatedAt = now;
  await dispatchPlatformNotification({
    userId: order.seekerAccountId,
    conversationId: order.id,
    type: 'PUJA_PAYMENT_VERIFIED',
    title: 'Temple Sankalpa Payment Confirmed',
    body: `Your Sankalpa for ${order.devoteeName} is queued with the temple priest.`,
    link: '/bookings',
  });
  return { ok: true as const, order, idempotent: false };
}

export async function submitPujaFulfillmentProof(input: {
  accountId: string;
  orderId: string;
  priestNote: string;
  performedAtIst?: string;
  prasadTrackingCode?: string | null;
  originalFileName: string;
  mimeType: string;
  buffer: Buffer;
}) {
  const { partner } = await getPartnerApplicationByAccount(input.accountId);
  if (!partner) return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Partner account required.' };

  let order: PujaOrderRecord | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.pujaOrder.findUnique({ where: { id: input.orderId } })) as PujaOrderRecord | null;
  } else {
    order = getV2MemoryState().pujaOrders.get(input.orderId) ?? null;
  }
  if (!order || order.partnerId !== partner.id) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Order not found for your temple.' };
  }
  if (order.paymentStatus !== 'PAID') {
    return { ok: false as const, status: 409, code: 'PAYMENT_REQUIRED', error: 'Only paid Puja orders can be fulfilled.' };
  }

  const fileErr = validateDocBuffer(input.mimeType, input.buffer);
  if (fileErr) return { ok: false as const, status: 400, code: 'INVALID_FILE', error: fileErr };

  const note = input.priestNote.trim();
  if (note.length < 5) {
    return { ok: false as const, status: 400, code: 'VALIDATION_ERROR', error: 'Provide priest completion note.' };
  }

  const saved = await savePrivateVerificationFile({
    consultantId: `puja_proof_${order.id}`,
    originalFileName: input.originalFileName,
    buffer: input.buffer,
  });
  const now = new Date();
  const performedAtIst = input.performedAtIst?.trim() || `${now.toISOString().slice(0, 16).replace('T', ' ')} IST`;

  if (assertDbOrMemoryAllowed()) {
    const proof = (await db.pujaFulfillmentProof.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        partnerId: partner.id,
        priestNote: note,
        performedAtIst,
        prasadTrackingCode: input.prasadTrackingCode?.trim() || null,
        storageKey: saved.storageKey,
        mimeType: input.mimeType,
        originalFileName: saved.safeName,
        sha256: saved.sha256,
      },
      update: {
        priestNote: note,
        performedAtIst,
        prasadTrackingCode: input.prasadTrackingCode?.trim() || null,
        storageKey: saved.storageKey,
        mimeType: input.mimeType,
        originalFileName: saved.safeName,
        sha256: saved.sha256,
      },
    })) as PujaFulfillmentProofRecord;
    const updatedOrder = (await db.pujaOrder.update({
      where: { id: order.id },
      data: { status: 'COMPLETED', completedAt: now },
    })) as PujaOrderRecord;
    await dispatchPlatformNotification({
      userId: order.seekerAccountId,
      conversationId: order.id,
      type: 'PUJA_PROOF_READY',
      title: 'Temple Ritual Proof Ready',
      body: `Sacred completion proof uploaded for ${order.devoteeName}'s Sankalpa.`,
      link: '/bookings',
    });
    return { ok: true as const, order: updatedOrder, proof };
  }

  const mem = getV2MemoryState();
  const proof: PujaFulfillmentProofRecord = {
    id: crypto.randomUUID(),
    orderId: order.id,
    partnerId: partner.id,
    priestNote: note,
    performedAtIst,
    prasadTrackingCode: input.prasadTrackingCode?.trim() || null,
    storageKey: saved.storageKey,
    mimeType: input.mimeType,
    originalFileName: saved.safeName,
    sha256: saved.sha256,
    createdAt: now,
  };
  mem.pujaProofs.set(order.id, proof);
  order.status = 'COMPLETED';
  order.completedAt = now;
  order.updatedAt = now;
  await dispatchPlatformNotification({
    userId: order.seekerAccountId,
    conversationId: order.id,
    type: 'PUJA_PROOF_READY',
    title: 'Temple Ritual Proof Ready',
    body: `Sacred completion proof uploaded for ${order.devoteeName}'s Sankalpa.`,
    link: '/bookings',
  });
  return { ok: true as const, order, proof };
}

export async function readPujaProofMedia(input: {
  orderId: string;
  callerAccountId: string;
  callerRoles: readonly string[];
}) {
  let order: (PujaOrderRecord & { partner?: SpiritualPartnerRecord | null; proof?: PujaFulfillmentProofRecord | null }) | null = null;
  if (assertDbOrMemoryAllowed()) {
    order = (await db.pujaOrder.findUnique({
      where: { id: input.orderId },
      include: { partner: true, proof: true },
    })) as (PujaOrderRecord & { partner?: SpiritualPartnerRecord | null; proof?: PujaFulfillmentProofRecord | null }) | null;
  } else {
    const mem = getV2MemoryState();
    const raw = mem.pujaOrders.get(input.orderId);
    if (raw) {
      order = {
        ...raw,
        partner: mem.partners.get(raw.partnerId) ?? null,
        proof: mem.pujaProofs.get(raw.id) ?? null,
      };
    }
  }
  if (!order || !order.proof) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Ritual proof not found.' };
  }
  const isAdmin =
    input.callerRoles.includes('ADMIN') || input.callerRoles.includes('SUPPORT_OPERATOR');
  const isOwner =
    order.seekerAccountId === input.callerAccountId ||
    order.partner?.accountId === input.callerAccountId;
  if (!isAdmin && !isOwner) {
    return { ok: false as const, status: 403, code: 'FORBIDDEN', error: 'Unauthorized proof access.' };
  }
  const bytes = await readPrivateVerificationFile(order.proof.storageKey);
  if (!bytes) return { ok: false as const, status: 404, code: 'FILE_MISSING', error: 'Proof file missing.' };
  return { ok: true as const, proof: order.proof, bytes };
}

export async function listSeekerPujaOrders(seekerAccountId: string) {
  if (assertDbOrMemoryAllowed()) {
    return (await db.pujaOrder.findMany({
      where: { seekerAccountId },
      orderBy: { createdAt: 'desc' },
      include: { partner: true, service: true, proof: true },
    })) as Array<
      PujaOrderRecord & {
        partner?: SpiritualPartnerRecord;
        service?: PujaServiceRecord;
        proof?: PujaFulfillmentProofRecord | null;
      }
    >;
  }
  const mem = getV2MemoryState();
  return Array.from(mem.pujaOrders.values())
    .filter((o) => o.seekerAccountId === seekerAccountId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((o) => ({
      ...o,
      partner: mem.partners.get(o.partnerId),
      service: mem.pujaServices.get(o.serviceId),
      proof: mem.pujaProofs.get(o.id) ?? null,
    }));
}

export async function listPartnerPujaOrders(accountId: string) {
  const { partner } = await getPartnerApplicationByAccount(accountId);
  if (!partner) return [];
  if (assertDbOrMemoryAllowed()) {
    return (await db.pujaOrder.findMany({
      where: { partnerId: partner.id },
      orderBy: { createdAt: 'desc' },
      include: { service: true, proof: true },
    })) as Array<
      PujaOrderRecord & {
        service?: PujaServiceRecord;
        proof?: PujaFulfillmentProofRecord | null;
      }
    >;
  }
  const mem = getV2MemoryState();
  return Array.from(mem.pujaOrders.values())
    .filter((o) => o.partnerId === partner.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((o) => ({
      ...o,
      service: mem.pujaServices.get(o.serviceId),
      proof: mem.pujaProofs.get(o.id) ?? null,
    }));
}
