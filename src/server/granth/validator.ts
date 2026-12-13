import crypto from 'node:crypto';

export type GranthRightsStatus =
  | 'PUBLIC_DOMAIN'
  | 'OPEN_LICENSE_ODBL'
  | 'OPEN_LICENSE_CC'
  | 'PUBLISHER_LICENSED'
  | 'CHITI_COMMISSIONED'
  | 'UNKNOWN'
  | 'RIGHTS_PENDING';

export type GranthEditorialState =
  | 'DRAFT'
  | 'VALIDATION_PASSED'
  | 'SCHOLAR_REVIEWED'
  | 'PUBLISHED'
  | 'ROLLED_BACK';

export interface EditorialSectionInput {
  id: string;
  title: string;
  passages: Array<{
    key: string;
    shlokaNo?: string;
    original: string;
    hindi?: string;
  }>;
}

export interface EditorialValidationIssue {
  code:
    | 'RIGHTS_UNVERIFIED'
    | 'MISSING_ATTRIBUTION'
    | 'EMPTY_SECTIONS'
    | 'DUPLICATE_PASSAGE_KEY'
    | 'DUPLICATE_TEXT_FINGERPRINT'
    | 'CORRUPT_ENCODING_CHAR'
    | 'LATIN_IN_DEVANAGARI'
    | 'COMPLETENESS_MISMATCH';
  severity: 'ERROR' | 'WARNING';
  message: string;
  location?: string;
}

export interface EditorialValidationReport {
  ok: boolean;
  checkedAt: string;
  actualPassageCount: number;
  expectedVerseCount: number;
  issues: EditorialValidationIssue[];
}

const VERIFIED_RIGHTS: ReadonlySet<GranthRightsStatus> = new Set([
  'PUBLIC_DOMAIN',
  'OPEN_LICENSE_ODBL',
  'OPEN_LICENSE_CC',
  'PUBLISHER_LICENSED',
  'CHITI_COMMISSIONED',
]);

export function parseEditorialPayload(payloadJson: string): EditorialSectionInput[] {
  try {
    const parsed = JSON.parse(payloadJson) as { sections?: EditorialSectionInput[] } | EditorialSectionInput[];
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.sections)) return parsed.sections;
    return [];
  } catch {
    return [];
  }
}

export function validateEditorialDraft(input: {
  rightsStatus: GranthRightsStatus;
  licenseSpdx?: string | null;
  attributionText?: string | null;
  completenessStatus: string;
  expectedVerseCount: number;
  payloadJson: string;
}): EditorialValidationReport {
  const issues: EditorialValidationIssue[] = [];

  if (!VERIFIED_RIGHTS.has(input.rightsStatus) || !input.licenseSpdx?.trim()) {
    issues.push({
      code: 'RIGHTS_UNVERIFIED',
      severity: 'ERROR',
      message: `Rights status (${input.rightsStatus}) or SPDX/contract license is incomplete; text remains quarantined from publication.`,
    });
  }

  if (!input.attributionText?.trim()) {
    issues.push({
      code: 'MISSING_ATTRIBUTION',
      severity: 'ERROR',
      message: 'Canonical source attribution / edition provenance string is required before approval.',
    });
  }

  const sections = parseEditorialPayload(input.payloadJson);
  const allPassages = sections.flatMap((s) =>
    (Array.isArray(s.passages) ? s.passages : []).map((p) => ({
      sectionId: s.id,
      ...p,
    }))
  );

  if (sections.length === 0 || allPassages.length === 0) {
    issues.push({
      code: 'EMPTY_SECTIONS',
      severity: 'ERROR',
      message: 'Payload must contain at least one structured section and passage.',
    });
  }

  const seenKeys = new Set<string>();
  const seenHashes = new Set<string>();

  for (const p of allPassages) {
    const key = String(p.key || '').trim();
    const orig = String(p.original || '').trim();
    if (!key || seenKeys.has(key)) {
      issues.push({
        code: 'DUPLICATE_PASSAGE_KEY',
        severity: 'ERROR',
        message: `Duplicate or empty passage key "${key || '(empty)'}" detected.`,
        location: `${p.sectionId}:${key}`,
      });
    } else {
      seenKeys.add(key);
    }

    if (orig.includes('\uFFFD')) {
      issues.push({
        code: 'CORRUPT_ENCODING_CHAR',
        severity: 'ERROR',
        message: 'UTF-8 replacement character (U+FFFD) found in canonical original text.',
        location: `${p.sectionId}:${key}`,
      });
    }

    // Detect corrupted Latin letters embedded inside Devanagari words (classic OCR/mojibake defect)
    if (/[\u0900-\u097F][A-Za-z]{2,}|[A-Za-z]{2,}[\u0900-\u097F]/.test(orig)) {
      issues.push({
        code: 'LATIN_IN_DEVANAGARI',
        severity: 'ERROR',
        message: 'Mixed ASCII Latin tokens embedded inside Devanagari word boundaries.',
        location: `${p.sectionId}:${key}`,
      });
    }

    const norm = orig.replace(/\s+/g, ' ').trim();
    if (norm.length > 0) {
      const digest = crypto.createHash('sha256').update(norm).digest('hex').slice(0, 16);
      if (seenHashes.has(digest)) {
        issues.push({
          code: 'DUPLICATE_TEXT_FINGERPRINT',
          severity: 'WARNING',
          message: `Repeated verse text fingerprint (${digest}) inside draft; verify intentional refrain vs accidental duplication.`,
          location: `${p.sectionId}:${key}`,
        });
      }
      seenHashes.add(digest);
    }
  }

  if (
    input.completenessStatus === 'COMPLETE_FOR_EDITION' &&
    input.expectedVerseCount > 0 &&
    allPassages.length < input.expectedVerseCount
  ) {
    issues.push({
      code: 'COMPLETENESS_MISMATCH',
      severity: 'ERROR',
      message: `Draft claims COMPLETE_FOR_EDITION (${input.expectedVerseCount} verses expected) but only stores ${allPassages.length} passages. Label FRAGMENTARY or complete ingestion.`,
    });
  }

  const hasError = issues.some((i) => i.severity === 'ERROR');
  return {
    ok: !hasError,
    checkedAt: new Date().toISOString(),
    actualPassageCount: allPassages.length,
    expectedVerseCount: input.expectedVerseCount,
    issues,
  };
}
