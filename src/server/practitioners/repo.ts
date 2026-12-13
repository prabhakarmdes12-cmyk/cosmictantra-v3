import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import { grantAccountRole } from '@/server/auth/session';
import type { UserRole } from '@/server/auth/types';
import { dispatchPlatformNotification } from '@/server/notifications/dispatcher';
import {
  deletePrivateVerificationFile,
  readPrivateVerificationFile,
  savePrivateVerificationFile,
  validateDocBuffer,
} from './privateStorage';
import {
  ALLOWED_VERIFICATION_TRANSITIONS,
  VERIFICATION_DOC_TYPES,
  type AvailabilitySlotRecord,
  type ConsultantRecord,
  type PayoutStatus,
  type PractitionerPayoutRecord,
  type PractitionerVerificationStatus,
  type SanitizedVerificationDoc,
  type VerificationDocRecord,
  type VerificationDocumentType,
  type VerificationReviewLogRecord,
} from './types';

function sanitizeDoc(doc: VerificationDocRecord): SanitizedVerificationDoc {
  return {
    id: doc.id,
    consultantId: doc.consultantId,
    docType: doc.docType,
    originalFileName: doc.originalFileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    sha256: doc.sha256,
    reviewStatus: doc.reviewStatus,
    reviewNote: doc.reviewNote,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    downloadUrl: `/api/v2/documents/${doc.id}`,
  };
}

function defaultConsultantData(input: { accountId: string; phone: string }): ConsultantRecord {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    publicId: crypto.randomUUID(),
    accountId: input.accountId,
    fullName: '',
    displayName: '',
    phone: input.phone,
    email: null,
    city: '',
    state: '',
    languages: ['Hindi', 'English'],
    expertise: ['Kundali'],
    yearsExperience: 0,
    biography: null,
    tradition: null,
    qualifications: null,
    pricePerSession: 501,
    durationMinutes: 30,
    badges: [],
    rating: 0,
    reviewCount: 0,
    isVerified: false,
    isActive: false,
    verificationStatus: 'DRAFT',
    verificationNotes: null,
    verifiedByAccountId: null,
    verifiedAt: null,
    submittedAt: null,
    rejectedReason: null,
    createdAt: now,
    updatedAt: now,
  };
}

export interface ApplicationBundle {
  consultant: ConsultantRecord | null;
  documents: SanitizedVerificationDoc[];
  logs: VerificationReviewLogRecord[];
}

export async function getApplicationByAccount(accountId: string): Promise<ApplicationBundle> {
  if (assertDbOrMemoryAllowed()) {
    const row = (await db.astrologyConsultant.findUnique({
      where: { accountId },
      include: {
        documents: { orderBy: { createdAt: 'desc' } },
        verificationLogs: { orderBy: { createdAt: 'desc' } },
      },
    })) as (ConsultantRecord & {
      documents: VerificationDocRecord[];
      verificationLogs: VerificationReviewLogRecord[];
    }) | null;

    if (!row) return { consultant: null, documents: [], logs: [] };
    return {
      consultant: row,
      documents: row.documents.map(sanitizeDoc),
      logs: row.verificationLogs,
    };
  }

  const mem = getV2MemoryState();
  const consultant =
    Array.from(mem.consultants.values()).find((c) => c.accountId === accountId) ?? null;
  if (!consultant) return { consultant: null, documents: [], logs: [] };

  const documents = Array.from(mem.verificationDocs.values())
    .filter((d) => d.consultantId === consultant.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map(sanitizeDoc);

  const logs = mem.verificationLogs
    .filter((l) => l.consultantId === consultant.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return { consultant, documents, logs };
}

export interface UpsertApplicationInput {
  fullName?: string;
  displayName?: string;
  email?: string | null;
  city?: string;
  state?: string;
  languages?: string[];
  expertise?: string[];
  yearsExperience?: number;
  biography?: string | null;
  tradition?: string | null;
  qualifications?: string | null;
  pricePerSession?: number;
  durationMinutes?: number;
}

export async function upsertApplicationDraft(input: {
  accountId: string;
  phone: string;
  patch: UpsertApplicationInput;
}): Promise<{ ok: true; consultant: ConsultantRecord } | { ok: false; code: string; error: string }> {
  const existingBundle = await getApplicationByAccount(input.accountId);
  const current = existingBundle.consultant;

  if (
    current &&
    (current.verificationStatus === 'SUBMITTED' ||
      current.verificationStatus === 'UNDER_REVIEW' ||
      current.verificationStatus === 'APPROVED' ||
      current.verificationStatus === 'SUSPENDED')
  ) {
    return {
      ok: false,
      code: 'APPLICATION_LOCKED',
      error: `Application cannot be edited while status is ${current.verificationStatus}.`,
    };
  }

  const nextStatus: PractitionerVerificationStatus =
    current?.verificationStatus === 'NEEDS_INFO' ? 'NEEDS_INFO' : 'DRAFT';

  const sanitizedPatch = {
    ...(input.patch.fullName !== undefined ? { fullName: input.patch.fullName.trim() } : {}),
    ...(input.patch.displayName !== undefined
      ? { displayName: input.patch.displayName.trim() }
      : {}),
    ...(input.patch.email !== undefined
      ? { email: input.patch.email ? input.patch.email.trim() : null }
      : {}),
    ...(input.patch.city !== undefined ? { city: input.patch.city.trim() } : {}),
    ...(input.patch.state !== undefined ? { state: input.patch.state.trim() } : {}),
    ...(Array.isArray(input.patch.languages)
      ? { languages: input.patch.languages.map((s) => s.trim()).filter(Boolean) }
      : {}),
    ...(Array.isArray(input.patch.expertise)
      ? { expertise: input.patch.expertise.map((s) => s.trim()).filter(Boolean) }
      : {}),
    ...(typeof input.patch.yearsExperience === 'number' && Number.isFinite(input.patch.yearsExperience)
      ? { yearsExperience: Math.max(0, Math.min(80, Math.round(input.patch.yearsExperience))) }
      : {}),
    ...(input.patch.biography !== undefined
      ? { biography: input.patch.biography ? input.patch.biography.trim() : null }
      : {}),
    ...(input.patch.tradition !== undefined
      ? { tradition: input.patch.tradition ? input.patch.tradition.trim() : null }
      : {}),
    ...(input.patch.qualifications !== undefined
      ? { qualifications: input.patch.qualifications ? input.patch.qualifications.trim() : null }
      : {}),
    ...(typeof input.patch.pricePerSession === 'number' && Number.isFinite(input.patch.pricePerSession)
      ? { pricePerSession: Math.max(101, Math.min(25000, Math.round(input.patch.pricePerSession))) }
      : {}),
    ...(typeof input.patch.durationMinutes === 'number' && Number.isFinite(input.patch.durationMinutes)
      ? { durationMinutes: Math.max(15, Math.min(120, Math.round(input.patch.durationMinutes))) }
      : {}),
  };

  if (assertDbOrMemoryAllowed()) {
    if (!current) {
      const created = (await db.astrologyConsultant.create({
        data: {
          accountId: input.accountId,
          phone: input.phone,
          fullName: sanitizedPatch.fullName || 'Applicant',
          displayName: sanitizedPatch.displayName || sanitizedPatch.fullName || 'Applicant',
          ...sanitizedPatch,
          isVerified: false,
          isActive: false,
          onboardingStatus: 'IN_PROGRESS',
          verificationStatus: 'DRAFT',
          badges: [],
          rating: 0,
        },
      })) as ConsultantRecord;
      return { ok: true, consultant: created };
    }

    const updated = (await db.astrologyConsultant.update({
      where: { id: current.id },
      data: {
        ...sanitizedPatch,
        verificationStatus: nextStatus,
        isVerified: false,
        isActive: false,
      },
    })) as ConsultantRecord;
    return { ok: true, consultant: updated };
  }

  const mem = getV2MemoryState();
  const base = current ?? defaultConsultantData({ accountId: input.accountId, phone: input.phone });
  const updated: ConsultantRecord = {
    ...base,
    ...sanitizedPatch,
    displayName:
      sanitizedPatch.displayName ||
      base.displayName ||
      sanitizedPatch.fullName ||
      base.fullName,
    verificationStatus: nextStatus,
    isVerified: false,
    isActive: false,
    updatedAt: new Date(),
  };
  mem.consultants.set(updated.id, updated);
  return { ok: true, consultant: updated };
}

export async function addApplicationDocument(input: {
  accountId: string;
  phone: string;
  docType: VerificationDocumentType;
  originalFileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ ok: true; document: SanitizedVerificationDoc } | { ok: false; code: string; error: string }> {
  if (!VERIFICATION_DOC_TYPES.includes(input.docType)) {
    return { ok: false, code: 'INVALID_DOC_TYPE', error: 'Invalid verification document type.' };
  }

  const fileError = validateDocBuffer(input.mimeType, input.buffer);
  if (fileError) {
    return { ok: false, code: 'INVALID_FILE', error: fileError };
  }

  let { consultant } = await getApplicationByAccount(input.accountId);
  if (!consultant) {
    const created = await upsertApplicationDraft({
      accountId: input.accountId,
      phone: input.phone,
      patch: {},
    });
    if (!created.ok) return created;
    consultant = created.consultant;
  }

  if (
    consultant.verificationStatus === 'APPROVED' ||
    consultant.verificationStatus === 'SUBMITTED' ||
    consultant.verificationStatus === 'UNDER_REVIEW' ||
    consultant.verificationStatus === 'SUSPENDED'
  ) {
    return {
      ok: false,
      code: 'APPLICATION_LOCKED',
      error: `Documents cannot be modified while application is ${consultant.verificationStatus}.`,
    };
  }

  const saved = await savePrivateVerificationFile({
    consultantId: consultant.id,
    originalFileName: input.originalFileName,
    buffer: input.buffer,
  });

  if (assertDbOrMemoryAllowed()) {
    const doc = (await db.practitionerVerificationDocument.create({
      data: {
        consultantId: consultant.id,
        docType: input.docType,
        originalFileName: saved.safeName,
        mimeType: input.mimeType,
        sizeBytes: input.buffer.byteLength,
        storageKey: saved.storageKey,
        sha256: saved.sha256,
        uploadedByAccountId: input.accountId,
        reviewStatus: 'PENDING',
      },
    })) as VerificationDocRecord;
    return { ok: true, document: sanitizeDoc(doc) };
  }

  const doc: VerificationDocRecord = {
    id: crypto.randomUUID(),
    consultantId: consultant.id,
    docType: input.docType,
    originalFileName: saved.safeName,
    mimeType: input.mimeType,
    sizeBytes: input.buffer.byteLength,
    storageKey: saved.storageKey,
    sha256: saved.sha256,
    uploadedByAccountId: input.accountId,
    reviewStatus: 'PENDING',
    reviewedByAccountId: null,
    reviewedAt: null,
    reviewNote: null,
    createdAt: new Date(),
  };
  getV2MemoryState().verificationDocs.set(doc.id, doc);
  return { ok: true, document: sanitizeDoc(doc) };
}

export async function removeApplicationDocument(input: {
  accountId: string;
  docId: string;
}): Promise<{ ok: true } | { ok: false; code: string; error: string }> {
  const { consultant } = await getApplicationByAccount(input.accountId);
  if (!consultant) {
    return { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Not authorized to access this document.' };
  }

  if (
    consultant.verificationStatus !== 'DRAFT' &&
    consultant.verificationStatus !== 'NEEDS_INFO' &&
    consultant.verificationStatus !== 'REJECTED'
  ) {
    return {
      ok: false,
      code: 'APPLICATION_LOCKED',
      error: 'Documents can only be removed before verification lock.',
    };
  }

  if (assertDbOrMemoryAllowed()) {
    const doc = (await db.practitionerVerificationDocument.findUnique({
      where: { id: input.docId },
    })) as VerificationDocRecord | null;
    if (!doc || doc.consultantId !== consultant.id) {
      return { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Not authorized to access this document.' };
    }
    await db.practitionerVerificationDocument.delete({ where: { id: doc.id } });
    await deletePrivateVerificationFile(doc.storageKey);
    return { ok: true };
  }

  const mem = getV2MemoryState();
  const doc = mem.verificationDocs.get(input.docId);
  if (!doc || doc.consultantId !== consultant.id) {
    return { ok: false, code: 'FORBIDDEN_OWNERSHIP', error: 'Not authorized to access this document.' };
  }
  mem.verificationDocs.delete(doc.id);
  await deletePrivateVerificationFile(doc.storageKey);
  return { ok: true };
}

export async function submitApplication(
  accountId: string
): Promise<{ ok: true; consultant: ConsultantRecord } | { ok: false; code: string; error: string }> {
  const bundle = await getApplicationByAccount(accountId);
  const c = bundle.consultant;
  if (!c) {
    return { ok: false, code: 'MISSING_DRAFT', error: 'Please complete your profile before submitting.' };
  }
  if (!ALLOWED_VERIFICATION_TRANSITIONS[c.verificationStatus].includes('SUBMITTED')) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      error: `Cannot submit application from status ${c.verificationStatus}.`,
    };
  }

  if (c.fullName.trim().length < 2 || !c.city.trim()) {
    return { ok: false, code: 'INCOMPLETE_PROFILE', error: 'Full name and city are required.' };
  }
  if (!c.qualifications || c.qualifications.trim().length < 3) {
    return { ok: false, code: 'INCOMPLETE_PROFILE', error: 'Academic or lineage qualifications are required.' };
  }
  if (c.languages.length === 0 || c.expertise.length === 0) {
    return { ok: false, code: 'INCOMPLETE_PROFILE', error: 'Select at least one language and expertise area.' };
  }

  const hasGovernmentId = bundle.documents.some(
    (d) => d.docType === 'PAN' || d.docType === 'AADHAAR_MASKED'
  );
  if (!hasGovernmentId) {
    return {
      ok: false,
      code: 'MISSING_KYC_DOC',
      error: 'Upload at least one government ID proof (PAN or Masked Aadhaar) before submitting.',
    };
  }

  const now = new Date();
  const prevStatus = c.verificationStatus;

  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.astrologyConsultant.update({
      where: { id: c.id },
      data: {
        verificationStatus: 'SUBMITTED',
        submittedAt: now,
        rejectedReason: null,
        isVerified: false,
        isActive: false,
      },
    })) as ConsultantRecord;
    await db.verificationReviewLog.create({
      data: {
        consultantId: c.id,
        actorAccountId: accountId,
        fromStatus: prevStatus,
        toStatus: 'SUBMITTED',
        reason: 'Applicant submitted application for verification.',
      },
    });
    return { ok: true, consultant: updated };
  }

  c.verificationStatus = 'SUBMITTED';
  c.submittedAt = now;
  c.rejectedReason = null;
  c.isVerified = false;
  c.isActive = false;
  c.updatedAt = now;

  getV2MemoryState().verificationLogs.push({
    id: crypto.randomUUID(),
    consultantId: c.id,
    actorAccountId: accountId,
    fromStatus: prevStatus,
    toStatus: 'SUBMITTED',
    reason: 'Applicant submitted application for verification.',
    createdAt: now,
  });

  return { ok: true, consultant: c };
}

export async function listApplicationsForAdmin(statusFilter?: string): Promise<ApplicationBundle[]> {
  if (assertDbOrMemoryAllowed()) {
    const rows = (await db.astrologyConsultant.findMany({
      where: statusFilter ? { verificationStatus: statusFilter } : undefined,
      orderBy: { updatedAt: 'desc' },
      include: {
        documents: { orderBy: { createdAt: 'desc' } },
        verificationLogs: { orderBy: { createdAt: 'desc' } },
      },
    })) as Array<
      ConsultantRecord & {
        documents: VerificationDocRecord[];
        verificationLogs: VerificationReviewLogRecord[];
      }
    >;

    return rows.map((r) => ({
      consultant: r,
      documents: r.documents.map(sanitizeDoc),
      logs: r.verificationLogs,
    }));
  }

  const mem = getV2MemoryState();
  const list = Array.from(mem.consultants.values())
    .filter((c) => (!statusFilter ? true : c.verificationStatus === statusFilter))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return list.map((c) => ({
    consultant: c,
    documents: Array.from(mem.verificationDocs.values())
      .filter((d) => d.consultantId === c.id)
      .map(sanitizeDoc),
    logs: mem.verificationLogs
      .filter((l) => l.consultantId === c.id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
  }));
}

export async function transitionVerificationStatus(input: {
  consultantId: string;
  actorAccountId: string;
  targetStatus: PractitionerVerificationStatus;
  reason?: string;
}): Promise<{ ok: true; consultant: ConsultantRecord } | { ok: false; code: string; error: string }> {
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
      error: `A review reason (minimum 3 characters) is required for ${input.targetStatus}.`,
    };
  }

  const now = new Date();
  let consultant: ConsultantRecord | null = null;

  if (assertDbOrMemoryAllowed()) {
    consultant = (await db.astrologyConsultant.findUnique({
      where: { id: input.consultantId },
    })) as ConsultantRecord | null;
  } else {
    consultant = getV2MemoryState().consultants.get(input.consultantId) ?? null;
  }

  if (!consultant) {
    return { ok: false, code: 'NOT_FOUND', error: 'Practitioner application not found.' };
  }

  const allowed = ALLOWED_VERIFICATION_TRANSITIONS[consultant.verificationStatus] ?? [];
  if (!allowed.includes(input.targetStatus)) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      error: `Cannot transition from ${consultant.verificationStatus} to ${input.targetStatus}.`,
    };
  }

  const prevStatus = consultant.verificationStatus;
  const isApproved = input.targetStatus === 'APPROVED';

  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.astrologyConsultant.update({
      where: { id: consultant.id },
      data: {
        verificationStatus: input.targetStatus,
        isVerified: isApproved,
        isActive: isApproved,
        onboardingStatus: isApproved ? 'COMPLETED' : 'IN_PROGRESS',
        badges: isApproved ? ['Verified Practitioner'] : [],
        verifiedByAccountId: isApproved ? input.actorAccountId : consultant.verifiedByAccountId,
        verifiedAt: isApproved ? now : consultant.verifiedAt,
        rejectedReason:
          input.targetStatus === 'REJECTED' ||
          input.targetStatus === 'NEEDS_INFO' ||
          input.targetStatus === 'SUSPENDED'
            ? reason
            : null,
        verificationNotes: reason || consultant.verificationNotes,
      },
    })) as ConsultantRecord;

    await db.verificationReviewLog.create({
      data: {
        consultantId: consultant.id,
        actorAccountId: input.actorAccountId,
        fromStatus: prevStatus,
        toStatus: input.targetStatus,
        reason: reason || null,
      },
    });

    if (isApproved && consultant.accountId) {
      await grantAccountRole({
        accountId: consultant.accountId,
        role: 'ASTROLOGER',
        grantedBy: input.actorAccountId,
      });
      await dispatchPlatformNotification({
        userId: consultant.accountId,
        conversationId: consultant.id,
        type: 'PRACTITIONER_VERIFIED',
        title: 'Astrologer Verification Approved',
        body: 'Your CosmicTantra scholar profile is now live for seekers.',
        link: '/astrologer/availability',
      });
    }

    return { ok: true, consultant: updated };
  }

  consultant.verificationStatus = input.targetStatus;
  consultant.isVerified = isApproved;
  consultant.isActive = isApproved;
  consultant.badges = isApproved ? ['Verified Practitioner'] : [];
  consultant.verifiedByAccountId = isApproved ? input.actorAccountId : consultant.verifiedByAccountId;
  consultant.verifiedAt = isApproved ? now : consultant.verifiedAt;
  consultant.rejectedReason =
    input.targetStatus === 'REJECTED' ||
    input.targetStatus === 'NEEDS_INFO' ||
    input.targetStatus === 'SUSPENDED'
      ? reason
      : null;
  consultant.verificationNotes = reason || consultant.verificationNotes;
  consultant.updatedAt = now;

  getV2MemoryState().verificationLogs.push({
    id: crypto.randomUUID(),
    consultantId: consultant.id,
    actorAccountId: input.actorAccountId,
    fromStatus: prevStatus,
    toStatus: input.targetStatus,
    reason: reason || null,
    createdAt: now,
  });

  if (isApproved && consultant.accountId) {
    await grantAccountRole({
      accountId: consultant.accountId,
      role: 'ASTROLOGER',
      grantedBy: input.actorAccountId,
    });
    await dispatchPlatformNotification({
      userId: consultant.accountId,
      conversationId: consultant.id,
      type: 'PRACTITIONER_VERIFIED',
      title: 'Astrologer Verification Approved',
      body: 'Your CosmicTantra scholar profile is now live for seekers.',
      link: '/astrologer/availability',
    });
  }

  return { ok: true, consultant };
}

export async function getAuthorizedDocumentContent(input: {
  docId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
}): Promise<{ doc: VerificationDocRecord; buffer: Buffer } | null> {
  const isStaff =
    input.actorRoles.includes('ADMIN') || input.actorRoles.includes('SUPPORT_OPERATOR');

  let doc: VerificationDocRecord | null = null;
  let ownerAccountId: string | null = null;

  if (assertDbOrMemoryAllowed()) {
    const row = (await db.practitionerVerificationDocument.findUnique({
      where: { id: input.docId },
      include: { consultant: { select: { accountId: true } } },
    })) as (VerificationDocRecord & { consultant: { accountId: string | null } }) | null;
    if (!row) return null;
    doc = row;
    ownerAccountId = row.consultant.accountId;
  } else {
    const mem = getV2MemoryState();
    doc = mem.verificationDocs.get(input.docId) ?? null;
    if (!doc) return null;
    ownerAccountId = mem.consultants.get(doc.consultantId)?.accountId ?? null;
  }

  const isOwner = Boolean(ownerAccountId && ownerAccountId === input.actorAccountId);
  if (!isOwner && !isStaff) {
    return null;
  }

  try {
    const buffer = await readPrivateVerificationFile(doc.storageKey);
    return { doc, buffer };
  } catch {
    return null;
  }
}

export async function listPublicApprovedAstrologers() {
  const mapPublic = (c: ConsultantRecord) => ({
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
    isVerified: true as const,
  });

  if (assertDbOrMemoryAllowed()) {
    const rows = (await db.astrologyConsultant.findMany({
      where: {
        verificationStatus: 'APPROVED',
        isVerified: true,
        isActive: true,
      },
      orderBy: { verifiedAt: 'desc' },
    })) as ConsultantRecord[];
    return rows.map(mapPublic);
  }

  const rows = Array.from(getV2MemoryState().consultants.values()).filter(
    (c) => c.verificationStatus === 'APPROVED' && c.isVerified && c.isActive
  );
  return rows.map(mapPublic);
}

// ============================================================================
// PHASE 2 (WF11, WF12-S03, WF13, BR05, BR08, BR15): AVAILABILITY, PROFILE & PAYOUTS
// ============================================================================

const PLATFORM_COMMISSION_RATE = 0.15; // Transparent 15% platform fee

export async function listWeeklySlotsForConsultant(
  consultantId: string
): Promise<AvailabilitySlotRecord[]> {
  if (assertDbOrMemoryAllowed()) {
    return (await db.practitionerAvailabilitySlot.findMany({
      where: { consultantId, isActive: true },
      orderBy: [{ dayOfWeek: 'asc' }, { startTimeIst: 'asc' }],
    })) as AvailabilitySlotRecord[];
  }
  const existing = getV2MemoryState().availabilitySlots.get(consultantId) ?? [];
  return existing.filter((s) => s.isActive);
}

export async function getPractitionerAvailability(accountId: string) {
  const bundle = await getApplicationByAccount(accountId);
  if (!bundle.consultant) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Astrologer profile not found.' };
  }
  const slots = await listWeeklySlotsForConsultant(bundle.consultant.id);
  return {
    ok: true as const,
    consultantId: bundle.consultant.id,
    verificationStatus: bundle.consultant.verificationStatus,
    isAvailableNow: Boolean(bundle.consultant.isAvailableNow),
    expressPriceInr: bundle.consultant.expressPriceInr ?? Math.max(101, Math.round(bundle.consultant.pricePerSession * 0.5)),
    weeklySlots: slots,
  };
}

export async function updatePractitionerAvailability(input: {
  accountId: string;
  isAvailableNow?: boolean;
  expressPriceInr?: number | null;
  weeklySlots?: Array<{ dayOfWeek: number; startTimeIst: string; endTimeIst: string }>;
}) {
  const bundle = await getApplicationByAccount(input.accountId);
  const c = bundle.consultant;
  if (!c) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Astrologer profile not found.' };
  }

  const nextAvailableNow =
    typeof input.isAvailableNow === 'boolean' ? input.isAvailableNow : Boolean(c.isAvailableNow);
  if (nextAvailableNow && c.verificationStatus !== 'APPROVED') {
    return {
      ok: false as const,
      status: 403,
      code: 'APPROVAL_REQUIRED',
      error: 'Only approved practitioners can go live for Available Now express consultations.',
    };
  }

  const nextExpressPrice =
    typeof input.expressPriceInr === 'number' && Number.isFinite(input.expressPriceInr)
      ? Math.max(101, Math.min(10000, Math.round(input.expressPriceInr)))
      : c.expressPriceInr ?? null;

  const validatedSlots = Array.isArray(input.weeklySlots)
    ? input.weeklySlots
        .filter(
          (s) =>
            Number.isInteger(s.dayOfWeek) &&
            s.dayOfWeek >= 0 &&
            s.dayOfWeek <= 6 &&
            /^\d{2}:\d{2}$/.test(s.startTimeIst) &&
            /^\d{2}:\d{2}$/.test(s.endTimeIst) &&
            s.startTimeIst < s.endTimeIst
        )
        .slice(0, 28)
    : null;

  if (assertDbOrMemoryAllowed()) {
    await db.astrologyConsultant.update({
      where: { id: c.id },
      data: {
        isAvailableNow: nextAvailableNow,
        expressPriceInr: nextExpressPrice,
      },
    });
    if (validatedSlots) {
      await db.practitionerAvailabilitySlot.deleteMany({ where: { consultantId: c.id } });
      if (validatedSlots.length > 0) {
        await db.practitionerAvailabilitySlot.createMany({
          data: validatedSlots.map((s) => ({
            consultantId: c.id,
            dayOfWeek: s.dayOfWeek,
            startTimeIst: s.startTimeIst,
            endTimeIst: s.endTimeIst,
            isActive: true,
          })),
        });
      }
    }
    return getPractitionerAvailability(input.accountId);
  }

  c.isAvailableNow = nextAvailableNow;
  c.expressPriceInr = nextExpressPrice;
  c.updatedAt = new Date();
  if (validatedSlots) {
    const now = new Date();
    getV2MemoryState().availabilitySlots.set(
      c.id,
      validatedSlots.map((s) => ({
        id: crypto.randomUUID(),
        consultantId: c.id,
        dayOfWeek: s.dayOfWeek,
        startTimeIst: s.startTimeIst,
        endTimeIst: s.endTimeIst,
        isActive: true,
        createdAt: now,
      }))
    );
  }
  return getPractitionerAvailability(input.accountId);
}

/**
 * BR05: Updates live public fields (bio, expertise, languages, fee, duration) on an
 * approved profile while staging sensitive identity/credential updates (`fullName`, `qualifications`)
 * cleanly in `pendingRevision` so existing approved public listing stays uninterrupted.
 */
export async function updateApprovedPractitionerProfile(input: {
  accountId: string;
  displayName?: string;
  biography?: string | null;
  languages?: string[];
  expertise?: string[];
  pricePerSession?: number;
  durationMinutes?: number;
  fullName?: string;
  qualifications?: string | null;
}) {
  const bundle = await getApplicationByAccount(input.accountId);
  const c = bundle.consultant;
  if (!c) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Astrologer profile not found.' };
  }
  if (c.verificationStatus !== 'APPROVED') {
    return {
      ok: false as const,
      status: 409,
      code: 'NOT_APPROVED',
      error: 'Complete verification approval on /astrologer/apply before editing live profile settings.',
    };
  }

  const livePatch: Record<string, unknown> = {};
  if (typeof input.displayName === 'string' && input.displayName.trim()) {
    livePatch.displayName = input.displayName.trim();
  }
  if (input.biography !== undefined) {
    livePatch.biography = input.biography ? input.biography.trim() : null;
  }
  if (Array.isArray(input.languages)) {
    const clean = input.languages.map((s) => s.trim()).filter(Boolean);
    if (clean.length > 0) livePatch.languages = clean;
  }
  if (Array.isArray(input.expertise)) {
    const clean = input.expertise.map((s) => s.trim()).filter(Boolean);
    if (clean.length > 0) livePatch.expertise = clean;
  }
  if (typeof input.pricePerSession === 'number' && Number.isFinite(input.pricePerSession)) {
    livePatch.pricePerSession = Math.max(101, Math.min(25000, Math.round(input.pricePerSession)));
  }
  if (typeof input.durationMinutes === 'number' && Number.isFinite(input.durationMinutes)) {
    livePatch.durationMinutes = Math.max(15, Math.min(120, Math.round(input.durationMinutes)));
  }

  const staged: Record<string, string> = {};
  if (typeof input.fullName === 'string' && input.fullName.trim() && input.fullName.trim() !== c.fullName) {
    staged.fullName = input.fullName.trim();
  }
  if (
    typeof input.qualifications === 'string' &&
    input.qualifications.trim() &&
    input.qualifications.trim() !== (c.qualifications ?? '')
  ) {
    staged.qualifications = input.qualifications.trim();
  }
  const hasStaged = Object.keys(staged).length > 0;

  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.astrologyConsultant.update({
      where: { id: c.id },
      data: {
        ...livePatch,
        ...(hasStaged
          ? {
              pendingRevision: {
                ...staged,
                requestedAt: new Date().toISOString(),
              },
            }
          : {}),
      },
    })) as ConsultantRecord;
    return { ok: true as const, consultant: updated, revisionStaged: hasStaged };
  }

  Object.assign(c, livePatch, { updatedAt: new Date() });
  if (hasStaged) {
    c.pendingRevision = {
      ...staged,
      requestedAt: new Date().toISOString(),
    };
  }
  return { ok: true as const, consultant: c, revisionStaged: hasStaged };
}

export async function reviewPractitionerRevision(input: {
  consultantId: string;
  adminAccountId: string;
  action: 'APPROVE' | 'REJECT';
  reason?: string;
}) {
  if (assertDbOrMemoryAllowed()) {
    const row = (await db.astrologyConsultant.findUnique({
      where: { id: input.consultantId },
    })) as ConsultantRecord | null;
    if (!row || !row.pendingRevision) {
      return { ok: false as const, status: 404, code: 'NO_REVISION', error: 'No pending revision found.' };
    }
    const rev = row.pendingRevision as Record<string, string>;
    const updated = (await db.astrologyConsultant.update({
      where: { id: row.id },
      data: {
        ...(input.action === 'APPROVE'
          ? {
              ...(rev.fullName ? { fullName: rev.fullName } : {}),
              ...(rev.qualifications ? { qualifications: rev.qualifications } : {}),
            }
          : {}),
        pendingRevision: null,
      },
    })) as ConsultantRecord;
    return { ok: true as const, consultant: updated };
  }

  const c = getV2MemoryState().consultants.get(input.consultantId);
  if (!c || !c.pendingRevision) {
    return { ok: false as const, status: 404, code: 'NO_REVISION', error: 'No pending revision found.' };
  }
  const rev = c.pendingRevision as Record<string, string>;
  if (input.action === 'APPROVE') {
    if (rev.fullName) c.fullName = rev.fullName;
    if (rev.qualifications) c.qualifications = rev.qualifications;
  }
  c.pendingRevision = null;
  c.updatedAt = new Date();
  return { ok: true as const, consultant: c };
}

export async function savePractitionerBankKyc(input: {
  accountId: string;
  bankAccountHolder: string;
  bankIfsc: string;
  accountNumber: string;
  upiId?: string | null;
}) {
  const bundle = await getApplicationByAccount(input.accountId);
  const c = bundle.consultant;
  if (!c) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Astrologer profile not found.' };
  }

  const holder = input.bankAccountHolder.trim();
  const ifsc = input.bankIfsc.trim().toUpperCase();
  const digits = input.accountNumber.replace(/\D/g, '');
  if (!holder || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) || digits.length < 6) {
    return {
      ok: false as const,
      status: 400,
      code: 'INVALID_BANK_KYC',
      error: 'Valid account holder name, 11-char IFSC, and account number are required.',
    };
  }
  const last4 = digits.slice(-4);
  const upi = input.upiId ? input.upiId.trim() : null;

  if (assertDbOrMemoryAllowed()) {
    const updated = (await db.astrologyConsultant.update({
      where: { id: c.id },
      data: {
        bankAccountHolder: holder,
        bankIfsc: ifsc,
        bankAccountLast4: last4,
        upiId: upi,
      },
    })) as ConsultantRecord;
    return { ok: true as const, consultant: updated };
  }

  c.bankAccountHolder = holder;
  c.bankIfsc = ifsc;
  c.bankAccountLast4 = last4;
  c.upiId = upi;
  c.updatedAt = new Date();
  return { ok: true as const, consultant: c };
}

export async function getPractitionerEarningsSummary(accountId: string) {
  const bundle = await getApplicationByAccount(accountId);
  const c = bundle.consultant;
  if (!c) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Astrologer profile not found.' };
  }

  let completedPaidBookings: Array<{ id: string; customerName: string; amount: number; completedAt: Date | null; scheduledStartAt: Date | null }> = [];
  let payouts: PractitionerPayoutRecord[] = [];

  if (assertDbOrMemoryAllowed()) {
    completedPaidBookings = await db.astrologyConsultation.findMany({
      where: { practitionerId: c.id, status: 'COMPLETED', paymentStatus: 'PAID' },
      orderBy: { completedAt: 'desc' },
      select: { id: true, customerName: true, amount: true, completedAt: true, scheduledStartAt: true },
    });
    payouts = (await db.practitionerPayout.findMany({
      where: { practitionerId: c.id },
      orderBy: { requestedAt: 'desc' },
    })) as PractitionerPayoutRecord[];
  } else {
    const mem = getV2MemoryState();
    completedPaidBookings = Array.from(mem.bookings.values())
      .filter((b) => b.practitionerId === c.id && b.status === 'COMPLETED' && b.paymentStatus === 'PAID')
      .map((b) => ({
        id: b.id,
        customerName: b.customerName,
        amount: b.amount,
        completedAt: b.completedAt,
        scheduledStartAt: b.scheduledStartAt,
      }));
    payouts = Array.from(mem.payouts.values())
      .filter((p) => p.practitionerId === c.id)
      .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime());
  }

  const grossEarnedInr = completedPaidBookings.reduce((sum, b) => sum + b.amount, 0);
  const totalCommissionInr = Math.round(grossEarnedInr * PLATFORM_COMMISSION_RATE);
  const netEarnedInr = grossEarnedInr - totalCommissionInr;

  const reservedOrPaidNetInr = payouts
    .filter((p) => p.status !== 'REJECTED')
    .reduce((sum, p) => sum + p.netInr, 0);
  const availableNetInr = Math.max(0, netEarnedInr - reservedOrPaidNetInr);

  return {
    ok: true as const,
    consultantId: c.id,
    displayName: c.displayName || c.fullName,
    commissionRatePercent: Math.round(PLATFORM_COMMISSION_RATE * 100),
    grossEarnedInr,
    totalCommissionInr,
    netEarnedInr,
    reservedOrPaidNetInr,
    availableNetInr,
    bankKycConfigured: Boolean(c.bankAccountHolder && c.bankIfsc && c.bankAccountLast4),
    bankSummary: c.bankAccountLast4
      ? {
          accountHolder: c.bankAccountHolder,
          ifsc: c.bankIfsc,
          accountLast4: c.bankAccountLast4,
          upiId: c.upiId ?? null,
        }
      : null,
    completedSessions: completedPaidBookings,
    payouts,
  };
}

export async function requestPractitionerPayout(input: {
  accountId: string;
  amountNetInr?: number;
}) {
  const summary = await getPractitionerEarningsSummary(input.accountId);
  if (!summary.ok) return summary;

  if (!summary.bankKycConfigured || !summary.bankSummary) {
    return {
      ok: false as const,
      status: 400,
      code: 'BANK_KYC_REQUIRED',
      error: 'Save Bank / UPI payout details before requesting a settlement.',
    };
  }

  const requestedNet =
    typeof input.amountNetInr === 'number' && Number.isFinite(input.amountNetInr)
      ? Math.round(input.amountNetInr)
      : summary.availableNetInr;

  if (requestedNet <= 0 || requestedNet > summary.availableNetInr) {
    return {
      ok: false as const,
      status: 400,
      code: 'INSUFFICIENT_BALANCE',
      error: `Requested amount (₹${requestedNet}) exceeds available withdrawable balance (₹${summary.availableNetInr}).`,
    };
  }

  const grossInr = Math.round(requestedNet / (1 - PLATFORM_COMMISSION_RATE));
  const commissionInr = grossInr - requestedNet;
  const destinationSummary = `${summary.bankSummary.accountHolder} · ****${summary.bankSummary.accountLast4} (${summary.bankSummary.ifsc})`;
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    const created = (await db.practitionerPayout.create({
      data: {
        practitionerId: summary.consultantId,
        grossInr,
        commissionInr,
        netInr: requestedNet,
        status: 'REQUESTED',
        destinationSummary,
      },
    })) as PractitionerPayoutRecord;
    return { ok: true as const, payout: created };
  }

  const record: PractitionerPayoutRecord = {
    id: crypto.randomUUID(),
    practitionerId: summary.consultantId,
    grossInr,
    commissionInr,
    netInr: requestedNet,
    status: 'REQUESTED',
    destinationSummary,
    adminNote: null,
    requestedAt: now,
    processedAt: null,
    processedByAccountId: null,
  };
  getV2MemoryState().payouts.set(record.id, record);
  return { ok: true as const, payout: record };
}

export async function listAllPayoutsForAdmin() {
  if (assertDbOrMemoryAllowed()) {
    return (await db.practitionerPayout.findMany({
      include: { practitioner: true },
      orderBy: { requestedAt: 'desc' },
    })) as Array<PractitionerPayoutRecord & { practitioner?: ConsultantRecord }>;
  }
  const mem = getV2MemoryState();
  return Array.from(mem.payouts.values())
    .sort((a, b) => b.requestedAt.getTime() - a.requestedAt.getTime())
    .map((p) => ({
      ...p,
      practitioner: mem.consultants.get(p.practitionerId),
    }));
}

export async function processPayoutByAdmin(input: {
  payoutId: string;
  adminAccountId: string;
  action: 'APPROVE' | 'PAID' | 'REJECT';
  note?: string;
}) {
  const nextStatus: PayoutStatus =
    input.action === 'APPROVE' ? 'APPROVED' : input.action === 'PAID' ? 'PAID' : 'REJECTED';
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    const existing = await db.practitionerPayout.findUnique({ where: { id: input.payoutId } });
    if (!existing) {
      return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Payout request not found.' };
    }
    const updated = (await db.practitionerPayout.update({
      where: { id: input.payoutId },
      data: {
        status: nextStatus,
        adminNote: input.note?.trim() || null,
        processedAt: now,
        processedByAccountId: input.adminAccountId,
      },
    })) as PractitionerPayoutRecord;
    return { ok: true as const, payout: updated };
  }

  const p = getV2MemoryState().payouts.get(input.payoutId);
  if (!p) {
    return { ok: false as const, status: 404, code: 'NOT_FOUND', error: 'Payout request not found.' };
  }
  p.status = nextStatus;
  p.adminNote = input.note?.trim() || null;
  p.processedAt = now;
  p.processedByAccountId = input.adminAccountId;
  return { ok: true as const, payout: p };
}
