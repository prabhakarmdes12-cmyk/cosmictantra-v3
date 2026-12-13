export const VERIFICATION_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
  'NEEDS_INFO',
] as const;

export type PractitionerVerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const VERIFICATION_DOC_TYPES = [
  'PAN',
  'AADHAAR_MASKED',
  'CERTIFICATE',
  'LINEAGE_LETTER',
  'BANK_CANCELLED_CHEQUE',
  'PORTRAIT',
] as const;

export type VerificationDocumentType = (typeof VERIFICATION_DOC_TYPES)[number];

export type DocumentReviewStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export const ALLOWED_VERIFICATION_TRANSITIONS: Record<
  PractitionerVerificationStatus,
  readonly PractitionerVerificationStatus[]
> = {
  DRAFT: ['SUBMITTED'],
  NEEDS_INFO: ['SUBMITTED'],
  SUBMITTED: ['UNDER_REVIEW', 'APPROVED', 'NEEDS_INFO', 'REJECTED'],
  UNDER_REVIEW: ['APPROVED', 'NEEDS_INFO', 'REJECTED'],
  APPROVED: ['SUSPENDED'],
  REJECTED: ['DRAFT', 'SUBMITTED'],
  SUSPENDED: ['APPROVED', 'REJECTED'],
};

export interface VerificationDocRecord {
  id: string;
  consultantId: string;
  docType: VerificationDocumentType;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  sha256: string;
  uploadedByAccountId: string;
  reviewStatus: DocumentReviewStatus;
  reviewedByAccountId: string | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
  createdAt: Date;
}

export interface SanitizedVerificationDoc {
  id: string;
  consultantId: string;
  docType: VerificationDocumentType;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  reviewStatus: DocumentReviewStatus;
  reviewNote: string | null;
  createdAt: string;
  downloadUrl: string;
}

export interface VerificationReviewLogRecord {
  id: string;
  consultantId: string;
  actorAccountId: string;
  fromStatus: PractitionerVerificationStatus;
  toStatus: PractitionerVerificationStatus;
  reason: string | null;
  createdAt: Date;
}

export interface ConsultantRecord {
  id: string;
  publicId: string | null;
  accountId: string | null;
  fullName: string;
  displayName: string;
  phone: string;
  email: string | null;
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
  isVerified: boolean;
  isActive: boolean;
  isAvailableNow?: boolean;
  expressPriceInr?: number | null;
  pendingRevision?: Record<string, unknown> | null;
  bankAccountHolder?: string | null;
  bankIfsc?: string | null;
  bankAccountLast4?: string | null;
  upiId?: string | null;
  verificationStatus: PractitionerVerificationStatus;
  verificationNotes: string | null;
  verifiedByAccountId: string | null;
  verifiedAt: Date | null;
  submittedAt: Date | null;
  rejectedReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AvailabilitySlotRecord {
  id: string;
  consultantId: string;
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  startTimeIst: string; // HH:MM
  endTimeIst: string; // HH:MM
  isActive: boolean;
  createdAt: Date;
}

export interface ConsultationReviewRecord {
  id: string;
  consultationId: string;
  practitionerId: string;
  seekerAccountId: string;
  seekerName: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
}

export type PayoutStatus = 'REQUESTED' | 'APPROVED' | 'PAID' | 'REJECTED';

export interface PractitionerPayoutRecord {
  id: string;
  practitionerId: string;
  grossInr: number;
  commissionInr: number;
  netInr: number;
  status: PayoutStatus;
  destinationSummary: string;
  adminNote: string | null;
  requestedAt: Date;
  processedAt: Date | null;
  processedByAccountId: string | null;
}
