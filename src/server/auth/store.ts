import crypto from 'node:crypto';
import { InMemoryIdentityStore } from '@/lib/pjos/identity/inMemoryIdentityStore';
import { PrismaIdentityStore, type PrismaLike } from '@/lib/pjos/identity/prismaIdentityStore';
import { IdentityService } from '@/lib/pjos/identity/identityService';
import { db } from '@/lib/db';
import type { UserRole } from './types';
import type { PjosGrantRow } from '@/lib/pjos/ownershipGuard';
import type {
  AvailabilitySlotRecord,
  ConsultantRecord,
  ConsultationReviewRecord,
  PractitionerPayoutRecord,
  VerificationDocRecord,
  VerificationReviewLogRecord,
} from '@/server/practitioners/types';
import type {
  ConsultationBookingRecord,
  ConsultationPaymentRecord,
} from '@/server/bookings/types';
import type {
  ConsultationDeliverableRecord,
  ConsultationDeliveryRecord,
  ConsultationMessageRecord,
  KashiHandoverConsentRecord,
} from '@/server/delivery/types';
import type {
  PartnerDocRecord,
  PujaFulfillmentProofRecord,
  PujaOrderRecord,
  PujaServiceRecord,
  SpiritualPartnerRecord,
} from '@/server/partners/types';
import type { ReportOrderRecord, ReportProductRecord } from '@/server/reports/types';

export interface OtpMemoryRecord {
  id: string;
  phone: string;
  otpHash: string;
  purpose: string;
  expiresAt: Date;
  verifiedAt: Date | null;
  attempts: number;
  createdAt: Date;
}

export interface SessionMemoryRecord {
  id: string;
  accountId: string;
  tokenHash: string;
  userAgent: string | null;
  ipHash: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export interface RoleGrantMemoryRecord {
  id: string;
  accountId: string;
  role: UserRole;
  grantedAt: Date;
  grantedBy: string | null;
  isActive: boolean;
}

export interface V2MemoryState {
  identity: InMemoryIdentityStore;
  otps: OtpMemoryRecord[];
  sessions: Map<string, SessionMemoryRecord>;
  roleGrants: Map<string, RoleGrantMemoryRecord[]>;
  consultants: Map<string, ConsultantRecord>;
  verificationDocs: Map<string, VerificationDocRecord>;
  verificationLogs: VerificationReviewLogRecord[];
  bookings: Map<string, ConsultationBookingRecord>;
  payments: Map<string, ConsultationPaymentRecord>;
  pjosGrants: PjosGrantRow[];
  deliverySessions: Map<string, ConsultationDeliveryRecord>;
  sessionMessages: Map<string, ConsultationMessageRecord[]>;
  deliverables: Map<string, ConsultationDeliverableRecord>;
  kashiHandovers: Map<string, KashiHandoverConsentRecord>;
  availabilitySlots: Map<string, AvailabilitySlotRecord[]>;
  reviews: Map<string, ConsultationReviewRecord>;
  payouts: Map<string, PractitionerPayoutRecord>;
  partners: Map<string, SpiritualPartnerRecord>;
  partnerDocs: Map<string, PartnerDocRecord>;
  pujaServices: Map<string, PujaServiceRecord>;
  pujaOrders: Map<string, PujaOrderRecord>;
  pujaProofs: Map<string, PujaFulfillmentProofRecord>;
  reportProducts: Map<string, ReportProductRecord>;
  reportOrders: Map<string, ReportOrderRecord>;
  notifications: Array<{
    id: string;
    userId: string;
    conversationId: string;
    type: string;
    title: string;
    body: string | null;
    link: string | null;
    read: boolean;
    createdAt: Date;
  }>;
  granthProgress: Map<string, any>;
  granthAnnotations: Map<string, any>;
  granthCollections: Map<string, any>;
  adhyayanEnrollments: Map<string, any>;
  granthEditorialEditions: Map<string, any>;
  granthEditorialLogs: any[];
}

const globalForV2 = globalThis as typeof globalThis & {
  __ctV2MemoryState?: V2MemoryState;
};

export function getV2MemoryState(): V2MemoryState {
  if (!globalForV2.__ctV2MemoryState) {
    globalForV2.__ctV2MemoryState = {
      identity: new InMemoryIdentityStore(),
      otps: [],
      sessions: new Map(),
      roleGrants: new Map(),
      consultants: new Map(),
      verificationDocs: new Map(),
      verificationLogs: [],
      bookings: new Map(),
      payments: new Map(),
      pjosGrants: [],
      deliverySessions: new Map(),
      sessionMessages: new Map(),
      deliverables: new Map(),
      kashiHandovers: new Map(),
      availabilitySlots: new Map(),
      reviews: new Map(),
      payouts: new Map(),
      partners: new Map(),
      partnerDocs: new Map(),
      pujaServices: new Map(),
      pujaOrders: new Map(),
      pujaProofs: new Map(),
      reportProducts: new Map(),
      reportOrders: new Map(),
      notifications: [],
      granthProgress: new Map(),
      granthAnnotations: new Map(),
      granthCollections: new Map(),
      adhyayanEnrollments: new Map(),
      granthEditorialEditions: new Map(),
      granthEditorialLogs: [],
    };
  }
  return globalForV2.__ctV2MemoryState;
}

export function isDatabaseConfigured(): boolean {
  if (!process.env.DATABASE_URL) return false;
  try {
    // Accessing db.$connect checks whether PrismaClient actually loaded (vs stub/unavailable).
    const candidate = db as unknown as { $connect?: unknown; pjosAccount?: unknown };
    return Boolean(candidate && typeof candidate.$connect === 'function' && candidate.pjosAccount);
  } catch {
    return false;
  }
}

export function assertDbOrMemoryAllowed(): boolean {
  if (isDatabaseConfigured()) return true;
  if (process.env.CT_REQUIRE_DB === 'true') {
    throw new Error('Database connection required (CT_REQUIRE_DB=true) but Prisma client / DATABASE_URL is unavailable.');
  }
  return false;
}

export function getIdentityService(): IdentityService {
  if (assertDbOrMemoryAllowed()) {
    return new IdentityService(new PrismaIdentityStore(db as unknown as PrismaLike));
  }
  return new IdentityService(getV2MemoryState().identity);
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hmacSha256Hex(value: string): string {
  const secret = process.env.CT_SESSION_SECRET || process.env.AUTH_SECRET || 'ct-v2-dev-secret-change-in-prod';
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}
