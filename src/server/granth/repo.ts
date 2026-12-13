import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import { findAdhyayanJourney } from '@/lib/granth/adhyayan';
import {
  parseEditorialPayload,
  validateEditorialDraft,
  type EditorialValidationReport,
  type GranthEditorialState,
  type GranthRightsStatus,
} from './validator';

export interface AccountProgressDTO {
  workSlug: string;
  editionId: string;
  sectionId: string;
  sectionTitle: string;
  passageKey: string;
  shlokaNo: string | null;
  percentComplete: number;
  updatedAt: string;
}

export interface AccountAnnotationDTO {
  id: string;
  workSlug: string;
  bookTitle: string;
  sectionId: string;
  passageKey: string;
  shlokaNo: string | null;
  kind: 'BOOKMARK' | 'HIGHLIGHT' | 'NOTE';
  highlightColor: string | null;
  excerpt: string;
  note: string;
  collectionId: string | null;
  isPrivate: boolean;
  updatedAt: string;
}

export interface StudyCollectionDTO {
  id: string;
  title: string;
  description: string | null;
  passageRefs: Array<{ workSlug: string; sectionId: string; passageKey: string; label: string }>;
  updatedAt: string;
}

export interface AdhyayanEnrollmentDTO {
  id: string;
  journeySlug: string;
  currentDay: number;
  completedDays: number[];
  reflectionNotes: Record<string, string>;
  remindersEnabled: boolean;
  preferredTimeIst: string | null;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  startedAt: string;
  updatedAt: string;
}

export interface GranthEditorialEditionDTO {
  id: string;
  workSlug: string;
  title: string;
  titleEn: string;
  tradition: string;
  contentType: string;
  editionSlug: string;
  editionLabel: string;
  completenessStatus: string;
  rightsStatus: GranthRightsStatus;
  licenseSpdx: string | null;
  rightsHolder: string | null;
  rightsSourceUrl: string | null;
  attributionText: string | null;
  expectedVerseCount: number;
  actualPassageCount: number;
  payloadJson: string;
  validationReport: EditorialValidationReport | null;
  state: GranthEditorialState;
  versionNumber: number;
  previousSnapshotId: string | null;
  createdByAccountId: string;
  reviewedByAccountId: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  auditLogs: Array<{
    id: string;
    actorAccountId: string;
    fromState: GranthEditorialState | null;
    toState: GranthEditorialState;
    note: string;
    createdAt: string;
  }>;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getGranthVaultForAccount(accountId: string): Promise<{
  progress: AccountProgressDTO[];
  annotations: AccountAnnotationDTO[];
  collections: StudyCollectionDTO[];
}> {
  if (assertDbOrMemoryAllowed()) {
    const [progRows, annRows, colRows] = await Promise.all([
      db.userGranthProgress.findMany({ where: { accountId }, orderBy: { updatedAt: 'desc' } }),
      db.userPassageAnnotation.findMany({ where: { accountId }, orderBy: { updatedAt: 'desc' } }),
      db.userStudyCollection.findMany({ where: { accountId }, orderBy: { updatedAt: 'desc' } }),
    ]);
    return {
      progress: progRows.map((r: any) => ({
        workSlug: r.workSlug,
        editionId: r.editionId,
        sectionId: r.sectionId,
        sectionTitle: r.sectionTitle,
        passageKey: r.passageKey,
        shlokaNo: r.shlokaNo ?? null,
        percentComplete: r.percentComplete,
        updatedAt: new Date(r.updatedAt).toISOString(),
      })),
      annotations: annRows.map((a: any) => ({
        id: a.id,
        workSlug: a.workSlug,
        bookTitle: a.bookTitle,
        sectionId: a.sectionId,
        passageKey: a.passageKey,
        shlokaNo: a.shlokaNo ?? null,
        kind: a.kind,
        highlightColor: a.highlightColor ?? null,
        excerpt: a.excerpt,
        note: a.note,
        collectionId: a.collectionId ?? null,
        isPrivate: true,
        updatedAt: new Date(a.updatedAt).toISOString(),
      })),
      collections: colRows.map((c: any) => ({
        id: c.id,
        title: c.title,
        description: c.description ?? null,
        passageRefs: safeParseJson(c.passageRefsJson, []),
        updatedAt: new Date(c.updatedAt).toISOString(),
      })),
    };
  }

  const mem = getV2MemoryState();
  const progress = Array.from(mem.granthProgress.values())
    .filter((p) => p.accountId === accountId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const annotations = Array.from(mem.granthAnnotations.values())
    .filter((a) => a.accountId === accountId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const collections = Array.from(mem.granthCollections.values())
    .filter((c) => c.accountId === accountId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return { progress, annotations, collections };
}

export async function upsertAccountProgress(
  accountId: string,
  input: Omit<AccountProgressDTO, 'updatedAt'>
): Promise<AccountProgressDTO> {
  const now = new Date().toISOString();
  if (assertDbOrMemoryAllowed()) {
    const saved = await db.userGranthProgress.upsert({
      where: { accountId_workSlug: { accountId, workSlug: input.workSlug } },
      create: { accountId, ...input },
      update: {
        editionId: input.editionId,
        sectionId: input.sectionId,
        sectionTitle: input.sectionTitle,
        passageKey: input.passageKey,
        shlokaNo: input.shlokaNo,
        percentComplete: input.percentComplete,
      },
    });
    return {
      workSlug: saved.workSlug,
      editionId: saved.editionId,
      sectionId: saved.sectionId,
      sectionTitle: saved.sectionTitle,
      passageKey: saved.passageKey,
      shlokaNo: saved.shlokaNo ?? null,
      percentComplete: saved.percentComplete,
      updatedAt: new Date(saved.updatedAt).toISOString(),
    };
  }

  const record: AccountProgressDTO & { accountId: string } = {
    accountId,
    workSlug: input.workSlug,
    editionId: input.editionId,
    sectionId: input.sectionId,
    sectionTitle: input.sectionTitle,
    passageKey: input.passageKey,
    shlokaNo: input.shlokaNo ?? null,
    percentComplete: input.percentComplete,
    updatedAt: now,
  };
  getV2MemoryState().granthProgress.set(`${accountId}:${input.workSlug}`, record);
  return record;
}

export async function upsertAccountAnnotation(
  accountId: string,
  input: {
    workSlug: string;
    bookTitle: string;
    sectionId: string;
    passageKey: string;
    shlokaNo?: string | null;
    kind?: 'BOOKMARK' | 'HIGHLIGHT' | 'NOTE';
    highlightColor?: string | null;
    excerpt: string;
    note?: string;
    collectionId?: string | null;
  }
): Promise<AccountAnnotationDTO> {
  const now = new Date().toISOString();
  const kind = input.kind ?? (input.note?.trim() ? 'NOTE' : 'BOOKMARK');

  if (assertDbOrMemoryAllowed()) {
    const saved = await db.userPassageAnnotation.upsert({
      where: {
        accountId_workSlug_passageKey: {
          accountId,
          workSlug: input.workSlug,
          passageKey: input.passageKey,
        },
      },
      create: {
        accountId,
        workSlug: input.workSlug,
        bookTitle: input.bookTitle,
        sectionId: input.sectionId,
        passageKey: input.passageKey,
        shlokaNo: input.shlokaNo ?? null,
        kind,
        highlightColor: input.highlightColor ?? null,
        excerpt: input.excerpt.slice(0, 240),
        note: input.note ?? '',
        collectionId: input.collectionId ?? null,
        isPrivate: true,
      },
      update: {
        sectionId: input.sectionId,
        shlokaNo: input.shlokaNo ?? null,
        kind,
        highlightColor: input.highlightColor ?? null,
        excerpt: input.excerpt.slice(0, 240),
        note: input.note ?? '',
        collectionId: input.collectionId ?? null,
      },
    });
    return {
      id: saved.id,
      workSlug: saved.workSlug,
      bookTitle: saved.bookTitle,
      sectionId: saved.sectionId,
      passageKey: saved.passageKey,
      shlokaNo: saved.shlokaNo ?? null,
      kind: saved.kind,
      highlightColor: saved.highlightColor ?? null,
      excerpt: saved.excerpt,
      note: saved.note,
      collectionId: saved.collectionId ?? null,
      isPrivate: true,
      updatedAt: new Date(saved.updatedAt).toISOString(),
    };
  }

  const memKey = `${accountId}:${input.workSlug}:${input.passageKey}`;
  const existing = getV2MemoryState().granthAnnotations.get(memKey);
  const record = {
    id: existing?.id ?? crypto.randomUUID(),
    accountId,
    workSlug: input.workSlug,
    bookTitle: input.bookTitle,
    sectionId: input.sectionId,
    passageKey: input.passageKey,
    shlokaNo: input.shlokaNo ?? null,
    kind,
    highlightColor: input.highlightColor ?? null,
    excerpt: input.excerpt.slice(0, 240),
    note: input.note ?? '',
    collectionId: input.collectionId ?? null,
    isPrivate: true,
    updatedAt: now,
  };
  getV2MemoryState().granthAnnotations.set(memKey, record);
  return record;
}

export async function deleteAccountAnnotation(
  accountId: string,
  annotationId: string
): Promise<'DELETED' | 'NOT_FOUND' | 'FORBIDDEN'> {
  if (assertDbOrMemoryAllowed()) {
    const existing = await db.userPassageAnnotation.findUnique({ where: { id: annotationId } });
    if (!existing) return 'NOT_FOUND';
    if (existing.accountId !== accountId) return 'FORBIDDEN';
    await db.userPassageAnnotation.delete({ where: { id: annotationId } });
    return 'DELETED';
  }

  const mem = getV2MemoryState().granthAnnotations;
  for (const [k, v] of mem.entries()) {
    if (v.id === annotationId) {
      if (v.accountId !== accountId) return 'FORBIDDEN';
      mem.delete(k);
      return 'DELETED';
    }
  }
  return 'NOT_FOUND';
}

export async function createAccountCollection(
  accountId: string,
  input: {
    title: string;
    description?: string;
    initialRef?: { workSlug: string; sectionId: string; passageKey: string; label: string };
  }
): Promise<StudyCollectionDTO> {
  const now = new Date().toISOString();
  const refs = input.initialRef ? [input.initialRef] : [];

  if (assertDbOrMemoryAllowed()) {
    const created = await db.userStudyCollection.create({
      data: {
        accountId,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        passageRefsJson: JSON.stringify(refs),
      },
    });
    return {
      id: created.id,
      title: created.title,
      description: created.description ?? null,
      passageRefs: refs,
      updatedAt: new Date(created.updatedAt).toISOString(),
    };
  }

  const id = crypto.randomUUID();
  const record = {
    id,
    accountId,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    passageRefs: refs,
    updatedAt: now,
  };
  getV2MemoryState().granthCollections.set(id, record);
  return record;
}

export async function syncGuestVaultToAccount(
  accountId: string,
  payload: {
    progressItems?: Array<{
      workSlug: string;
      editionId?: string;
      sectionId: string;
      sectionTitle: string;
      passageKey: string;
      shlokaNo?: string | null;
      percentComplete?: number;
    }>;
    annotations?: Array<{
      workSlug: string;
      bookTitle: string;
      sectionId: string;
      passageKey: string;
      shlokaNo?: string | null;
      excerpt: string;
      note?: string;
    }>;
  }
): Promise<{ syncedProgress: number; syncedAnnotations: number }> {
  let syncedProgress = 0;
  let syncedAnnotations = 0;

  for (const item of payload.progressItems ?? []) {
    if (!item.workSlug || !item.sectionId) continue;
    await upsertAccountProgress(accountId, {
      workSlug: item.workSlug,
      editionId: item.editionId || `${item.workSlug}-edition`,
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      passageKey: item.passageKey || `${item.sectionId}:1`,
      shlokaNo: item.shlokaNo ?? null,
      percentComplete: item.percentComplete ?? 10,
    });
    syncedProgress += 1;
  }

  for (const ann of payload.annotations ?? []) {
    if (!ann.workSlug || !ann.passageKey) continue;
    await upsertAccountAnnotation(accountId, {
      workSlug: ann.workSlug,
      bookTitle: ann.bookTitle,
      sectionId: ann.sectionId,
      passageKey: ann.passageKey,
      shlokaNo: ann.shlokaNo ?? null,
      excerpt: ann.excerpt || ann.passageKey,
      note: ann.note ?? '',
      kind: ann.note?.trim() ? 'NOTE' : 'BOOKMARK',
    });
    syncedAnnotations += 1;
  }

  return { syncedProgress, syncedAnnotations };
}

export async function listAdhyayanEnrollments(accountId: string): Promise<AdhyayanEnrollmentDTO[]> {
  if (assertDbOrMemoryAllowed()) {
    const rows = await db.adhyayanEnrollment.findMany({
      where: { accountId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((r: any) => ({
      id: r.id,
      journeySlug: r.journeySlug,
      currentDay: r.currentDay,
      completedDays: safeParseJson<number[]>(r.completedDaysJson, []),
      reflectionNotes: safeParseJson<Record<string, string>>(r.reflectionNotesJson, {}),
      remindersEnabled: Boolean(r.remindersEnabled),
      preferredTimeIst: r.preferredTimeIst ?? null,
      quietHoursStart: r.quietHoursStart ?? null,
      quietHoursEnd: r.quietHoursEnd ?? null,
      startedAt: new Date(r.startedAt).toISOString(),
      updatedAt: new Date(r.updatedAt).toISOString(),
    }));
  }

  return Array.from(getV2MemoryState().adhyayanEnrollments.values())
    .filter((e) => e.accountId === accountId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function enrollOrUpdateAdhyayan(
  accountId: string,
  input: {
    journeySlug: string;
    action: 'ENROLL' | 'COMPLETE_DAY' | 'UPDATE_REMINDER';
    dayNumber?: number;
    reflectionNote?: string;
    remindersEnabled?: boolean;
    preferredTimeIst?: string | null;
    quietHoursStart?: string | null;
    quietHoursEnd?: string | null;
  }
): Promise<AdhyayanEnrollmentDTO | null> {
  const journey = findAdhyayanJourney(input.journeySlug);
  if (!journey) return null;

  const existingList = await listAdhyayanEnrollments(accountId);
  const existing = existingList.find((e) => e.journeySlug === input.journeySlug);

  const completedDays = new Set<number>(existing?.completedDays ?? []);
  const reflectionNotes: Record<string, string> = { ...(existing?.reflectionNotes ?? {}) };
  let currentDay = existing?.currentDay ?? 1;

  if (input.action === 'COMPLETE_DAY' && input.dayNumber && input.dayNumber >= 1 && input.dayNumber <= journey.durationDays) {
    completedDays.add(input.dayNumber);
    if (input.reflectionNote?.trim()) {
      reflectionNotes[String(input.dayNumber)] = input.reflectionNote.trim();
    }
    currentDay = Math.min(journey.durationDays, Math.max(currentDay, input.dayNumber + 1));
  }

  const remindersEnabled =
    input.remindersEnabled !== undefined ? input.remindersEnabled : (existing?.remindersEnabled ?? false);
  const preferredTimeIst =
    input.preferredTimeIst !== undefined ? input.preferredTimeIst : (existing?.preferredTimeIst ?? '07:00');
  const quietHoursStart =
    input.quietHoursStart !== undefined ? input.quietHoursStart : (existing?.quietHoursStart ?? '22:00');
  const quietHoursEnd =
    input.quietHoursEnd !== undefined ? input.quietHoursEnd : (existing?.quietHoursEnd ?? '05:30');

  const completedArr = Array.from(completedDays).sort((a, b) => a - b);
  const now = new Date().toISOString();

  if (assertDbOrMemoryAllowed()) {
    const saved = await db.adhyayanEnrollment.upsert({
      where: { accountId_journeySlug: { accountId, journeySlug: input.journeySlug } },
      create: {
        accountId,
        journeySlug: input.journeySlug,
        currentDay,
        completedDaysJson: JSON.stringify(completedArr),
        reflectionNotesJson: JSON.stringify(reflectionNotes),
        remindersEnabled,
        preferredTimeIst,
        quietHoursStart,
        quietHoursEnd,
      },
      update: {
        currentDay,
        completedDaysJson: JSON.stringify(completedArr),
        reflectionNotesJson: JSON.stringify(reflectionNotes),
        remindersEnabled,
        preferredTimeIst,
        quietHoursStart,
        quietHoursEnd,
      },
    });
    return {
      id: saved.id,
      journeySlug: saved.journeySlug,
      currentDay: saved.currentDay,
      completedDays: completedArr,
      reflectionNotes,
      remindersEnabled: Boolean(saved.remindersEnabled),
      preferredTimeIst: saved.preferredTimeIst ?? null,
      quietHoursStart: saved.quietHoursStart ?? null,
      quietHoursEnd: saved.quietHoursEnd ?? null,
      startedAt: new Date(saved.startedAt).toISOString(),
      updatedAt: new Date(saved.updatedAt).toISOString(),
    };
  }

  const record: AdhyayanEnrollmentDTO & { accountId: string } = {
    id: existing?.id ?? crypto.randomUUID(),
    accountId,
    journeySlug: input.journeySlug,
    currentDay,
    completedDays: completedArr,
    reflectionNotes,
    remindersEnabled,
    preferredTimeIst,
    quietHoursStart,
    quietHoursEnd,
    startedAt: existing?.startedAt ?? now,
    updatedAt: now,
  };
  getV2MemoryState().adhyayanEnrollments.set(`${accountId}:${input.journeySlug}`, record);
  return record;
}

// ==========================================
// G5: Editorial Ingestion, Validation, Review & Rollback
// ==========================================

function ensureSeededQuarantineNotice(): void {
  const mem = getV2MemoryState();
  if (mem.granthEditorialEditions.size > 0) return;

  const now = new Date().toISOString();
  const siddhaPayload = JSON.stringify({
    sections: [
      {
        id: 'quarantine-preview',
        title: 'Quarantined Source Record',
        passages: [
          {
            key: 'quarantine-1',
            shlokaNo: 'Preview Redacted',
            original: 'संग्रहीत ग्रन्थ प्रकाशन अधिकार सत्यापन लम्बित है।',
          },
        ],
      },
    ],
  });
  const validation = validateEditorialDraft({
    rightsStatus: 'RIGHTS_PENDING',
    licenseSpdx: '',
    attributionText: '',
    completenessStatus: 'FRAGMENTARY',
    expectedVerseCount: 1,
    payloadJson: siddhaPayload,
  });

  const seededId = 'editorial-quarantine-siddha-stuti';
  mem.granthEditorialEditions.set(seededId, {
    id: seededId,
    workSlug: 'siddha-stuti',
    title: 'सिद्ध स्तुति संग्रह (Siddha Stuti — Quarantined)',
    titleEn: 'Siddha Stuti Collection (Rights Pending Quarantine)',
    tradition: 'SADHANA',
    contentType: 'STUTI',
    editionSlug: 'siddha-stuti-quarantine-v1',
    editionLabel: 'Archival Hold — Rights Pending',
    completenessStatus: 'FRAGMENTARY',
    rightsStatus: 'RIGHTS_PENDING',
    licenseSpdx: null,
    rightsHolder: 'Modern Commentary Attribution Pending',
    rightsSourceUrl: null,
    attributionText: null,
    expectedVerseCount: 1,
    actualPassageCount: 1,
    payloadJson: siddhaPayload,
    validationReport: validation,
    state: 'DRAFT',
    versionNumber: 1,
    previousSnapshotId: null,
    createdByAccountId: 'system-seed',
    reviewedByAccountId: null,
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
    auditLogs: [
      {
        id: 'audit-quarantine-seed',
        actorAccountId: 'system-seed',
        fromState: null,
        toState: 'DRAFT',
        note: 'Quarantined in G5 queue pending commercial rights documentation.',
        createdAt: now,
      },
    ],
  });
}

function mapDbEdition(r: any): GranthEditorialEditionDTO {
  return {
    id: r.id,
    workSlug: r.workSlug,
    title: r.title,
    titleEn: r.titleEn,
    tradition: r.tradition,
    contentType: r.contentType,
    editionSlug: r.editionSlug,
    editionLabel: r.editionLabel,
    completenessStatus: r.completenessStatus,
    rightsStatus: r.rightsStatus,
    licenseSpdx: r.licenseSpdx ?? null,
    rightsHolder: r.rightsHolder ?? null,
    rightsSourceUrl: r.rightsSourceUrl ?? null,
    attributionText: r.attributionText ?? null,
    expectedVerseCount: r.expectedVerseCount,
    actualPassageCount: r.actualPassageCount,
    payloadJson: r.payloadJson,
    validationReport: safeParseJson<EditorialValidationReport | null>(r.validationReportJson, null),
    state: r.state,
    versionNumber: r.versionNumber,
    previousSnapshotId: r.previousSnapshotId ?? null,
    createdByAccountId: r.createdByAccountId,
    reviewedByAccountId: r.reviewedByAccountId ?? null,
    publishedAt: r.publishedAt ? new Date(r.publishedAt).toISOString() : null,
    createdAt: new Date(r.createdAt).toISOString(),
    updatedAt: new Date(r.updatedAt).toISOString(),
    auditLogs: Array.isArray(r.auditLogs)
      ? r.auditLogs.map((l: any) => ({
          id: l.id,
          actorAccountId: l.actorAccountId,
          fromState: l.fromState ?? null,
          toState: l.toState,
          note: l.note,
          createdAt: new Date(l.createdAt).toISOString(),
        }))
      : [],
  };
}

export async function listEditorialEditions(): Promise<GranthEditorialEditionDTO[]> {
  if (assertDbOrMemoryAllowed()) {
    const rows = await db.granthEditorialEdition.findMany({
      include: { auditLogs: { orderBy: { createdAt: 'desc' } } },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(mapDbEdition);
  }

  ensureSeededQuarantineNotice();
  return Array.from(getV2MemoryState().granthEditorialEditions.values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

export async function createEditorialDraft(
  actorAccountId: string,
  input: {
    workSlug: string;
    title: string;
    titleEn: string;
    tradition: string;
    contentType: string;
    editionSlug: string;
    editionLabel: string;
    completenessStatus: string;
    rightsStatus: GranthRightsStatus;
    licenseSpdx?: string | null;
    rightsHolder?: string | null;
    rightsSourceUrl?: string | null;
    attributionText?: string | null;
    expectedVerseCount: number;
    payloadJson: string;
  }
): Promise<GranthEditorialEditionDTO> {
  const sections = parseEditorialPayload(input.payloadJson);
  const actualPassageCount = sections.reduce((acc, s) => acc + (s.passages?.length ?? 0), 0);
  const now = new Date().toISOString();

  if (assertDbOrMemoryAllowed()) {
    const created = await db.granthEditorialEdition.create({
      data: {
        workSlug: input.workSlug.trim(),
        title: input.title.trim(),
        titleEn: input.titleEn.trim(),
        tradition: input.tradition,
        contentType: input.contentType,
        editionSlug: input.editionSlug.trim(),
        editionLabel: input.editionLabel.trim(),
        completenessStatus: input.completenessStatus,
        rightsStatus: input.rightsStatus,
        licenseSpdx: input.licenseSpdx?.trim() || null,
        rightsHolder: input.rightsHolder?.trim() || null,
        rightsSourceUrl: input.rightsSourceUrl?.trim() || null,
        attributionText: input.attributionText?.trim() || null,
        expectedVerseCount: Number(input.expectedVerseCount) || 0,
        actualPassageCount,
        payloadJson: input.payloadJson,
        state: 'DRAFT',
        createdByAccountId: actorAccountId,
        auditLogs: {
          create: {
            actorAccountId,
            fromState: null,
            toState: 'DRAFT',
            note: 'Editorial draft created via G5 ingestion workbench.',
          },
        },
      },
      include: { auditLogs: { orderBy: { createdAt: 'desc' } } },
    });
    return mapDbEdition(created);
  }

  ensureSeededQuarantineNotice();
  const id = crypto.randomUUID();
  const record: GranthEditorialEditionDTO = {
    id,
    workSlug: input.workSlug.trim(),
    title: input.title.trim(),
    titleEn: input.titleEn.trim(),
    tradition: input.tradition,
    contentType: input.contentType,
    editionSlug: input.editionSlug.trim(),
    editionLabel: input.editionLabel.trim(),
    completenessStatus: input.completenessStatus,
    rightsStatus: input.rightsStatus,
    licenseSpdx: input.licenseSpdx?.trim() || null,
    rightsHolder: input.rightsHolder?.trim() || null,
    rightsSourceUrl: input.rightsSourceUrl?.trim() || null,
    attributionText: input.attributionText?.trim() || null,
    expectedVerseCount: Number(input.expectedVerseCount) || 0,
    actualPassageCount,
    payloadJson: input.payloadJson,
    validationReport: null,
    state: 'DRAFT',
    versionNumber: 1,
    previousSnapshotId: null,
    createdByAccountId: actorAccountId,
    reviewedByAccountId: null,
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
    auditLogs: [
      {
        id: crypto.randomUUID(),
        actorAccountId,
        fromState: null,
        toState: 'DRAFT',
        note: 'Editorial draft created via G5 ingestion workbench.',
        createdAt: now,
      },
    ],
  };
  getV2MemoryState().granthEditorialEditions.set(id, record);
  return record;
}

export async function transitionEditorialEdition(
  actorAccountId: string,
  editionId: string,
  action: 'VALIDATE' | 'SCHOLAR_REVIEW' | 'PUBLISH' | 'ROLLBACK',
  note?: string
): Promise<
  | { ok: true; edition: GranthEditorialEditionDTO }
  | { ok: false; status: number; code: string; error: string; validationReport?: EditorialValidationReport }
> {
  const all = await listEditorialEditions();
  const current = all.find((e) => e.id === editionId);
  if (!current) {
    return { ok: false, status: 404, code: 'NOT_FOUND', error: 'Editorial edition record not found.' };
  }

  const now = new Date().toISOString();

  if (action === 'VALIDATE') {
    const report = validateEditorialDraft({
      rightsStatus: current.rightsStatus,
      licenseSpdx: current.licenseSpdx,
      attributionText: current.attributionText,
      completenessStatus: current.completenessStatus,
      expectedVerseCount: current.expectedVerseCount,
      payloadJson: current.payloadJson,
    });
    const nextState: GranthEditorialState = report.ok ? 'VALIDATION_PASSED' : 'DRAFT';
    const auditNote =
      note?.trim() ||
      (report.ok
        ? `Automated QA passed (${report.actualPassageCount} passages verified).`
        : `Validation blocked (${report.issues.filter((i) => i.severity === 'ERROR').length} errors).`);

    if (assertDbOrMemoryAllowed()) {
      const updated = await db.granthEditorialEdition.update({
        where: { id: editionId },
        data: {
          actualPassageCount: report.actualPassageCount,
          validationReportJson: JSON.stringify(report),
          state: nextState,
          auditLogs: {
            create: { actorAccountId, fromState: current.state, toState: nextState, note: auditNote },
          },
        },
        include: { auditLogs: { orderBy: { createdAt: 'desc' } } },
      });
      const mapped = mapDbEdition(updated);
      if (!report.ok) {
        return {
          ok: false,
          status: 422,
          code: 'VALIDATION_FAILED',
          error: report.issues.map((i) => i.message).join(' | '),
          validationReport: report,
        };
      }
      return { ok: true, edition: mapped };
    }

    current.actualPassageCount = report.actualPassageCount;
    current.validationReport = report;
    current.state = nextState;
    current.updatedAt = now;
    current.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorAccountId,
      fromState: current.state,
      toState: nextState,
      note: auditNote,
      createdAt: now,
    });
    if (!report.ok) {
      return {
        ok: false,
        status: 422,
        code: 'VALIDATION_FAILED',
        error: report.issues.map((i) => i.message).join(' | '),
        validationReport: report,
      };
    }
    return { ok: true, edition: current };
  }

  if (action === 'SCHOLAR_REVIEW') {
    if (current.state !== 'VALIDATION_PASSED') {
      return {
        ok: false,
        status: 409,
        code: 'REQUIRES_VALIDATION',
        error: 'Edition must pass automated validation (VALIDATION_PASSED) before scholar sign-off.',
      };
    }
    const auditNote = note?.trim() || 'Scholar sample verification signed off.';
    if (assertDbOrMemoryAllowed()) {
      const updated = await db.granthEditorialEdition.update({
        where: { id: editionId },
        data: {
          state: 'SCHOLAR_REVIEWED',
          reviewedByAccountId: actorAccountId,
          auditLogs: {
            create: { actorAccountId, fromState: current.state, toState: 'SCHOLAR_REVIEWED', note: auditNote },
          },
        },
        include: { auditLogs: { orderBy: { createdAt: 'desc' } } },
      });
      return { ok: true, edition: mapDbEdition(updated) };
    }

    current.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorAccountId,
      fromState: current.state,
      toState: 'SCHOLAR_REVIEWED',
      note: auditNote,
      createdAt: now,
    });
    current.state = 'SCHOLAR_REVIEWED';
    current.reviewedByAccountId = actorAccountId;
    current.updatedAt = now;
    return { ok: true, edition: current };
  }

  if (action === 'PUBLISH') {
    if (current.state !== 'SCHOLAR_REVIEWED') {
      return {
        ok: false,
        status: 409,
        code: 'REQUIRES_SCHOLAR_REVIEW',
        error: 'Cannot publish without SCHOLAR_REVIEWED status and verified rights.',
      };
    }
    const priorPublished = all.find((e) => e.workSlug === current.workSlug && e.state === 'PUBLISHED' && e.id !== current.id);
    const auditNote = note?.trim() || `Published edition ${current.editionSlug}.`;

    if (assertDbOrMemoryAllowed()) {
      const updated = await db.granthEditorialEdition.update({
        where: { id: editionId },
        data: {
          state: 'PUBLISHED',
          previousSnapshotId: priorPublished?.id ?? null,
          publishedAt: new Date(),
          auditLogs: {
            create: { actorAccountId, fromState: current.state, toState: 'PUBLISHED', note: auditNote },
          },
        },
        include: { auditLogs: { orderBy: { createdAt: 'desc' } } },
      });
      return { ok: true, edition: mapDbEdition(updated) };
    }

    current.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorAccountId,
      fromState: current.state,
      toState: 'PUBLISHED',
      note: auditNote,
      createdAt: now,
    });
    current.state = 'PUBLISHED';
    current.previousSnapshotId = priorPublished?.id ?? null;
    current.publishedAt = now;
    current.updatedAt = now;
    return { ok: true, edition: current };
  }

  // ROLLBACK
  if (current.state !== 'PUBLISHED') {
    return {
      ok: false,
      status: 409,
      code: 'NOT_PUBLISHED',
      error: 'Only PUBLISHED editions can be rolled back.',
    };
  }
  const auditNote = note?.trim() || `Rolled back ${current.editionSlug} without affecting Seeker study notes.`;
  if (assertDbOrMemoryAllowed()) {
    const updated = await db.granthEditorialEdition.update({
      where: { id: editionId },
      data: {
        state: 'ROLLED_BACK',
        auditLogs: {
          create: { actorAccountId, fromState: current.state, toState: 'ROLLED_BACK', note: auditNote },
        },
      },
      include: { auditLogs: { orderBy: { createdAt: 'desc' } } },
    });
    return { ok: true, edition: mapDbEdition(updated) };
  }

  current.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorAccountId,
    fromState: current.state,
    toState: 'ROLLED_BACK',
    note: auditNote,
    createdAt: now,
  });
  current.state = 'ROLLED_BACK';
  current.updatedAt = now;
  return { ok: true, edition: current };
}
