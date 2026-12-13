export const DELIVERY_STATES = [
  'WAITING',
  'CONNECTING',
  'ACTIVE',
  'INTERRUPTED',
  'RECONNECTING',
  'COMPLETED',
  'FAILED',
] as const;

export type SessionDeliveryState = (typeof DELIVERY_STATES)[number];

export const ALLOWED_DELIVERY_TRANSITIONS: Record<
  SessionDeliveryState,
  readonly SessionDeliveryState[]
> = {
  WAITING: ['CONNECTING', 'ACTIVE', 'COMPLETED', 'FAILED'],
  CONNECTING: ['ACTIVE', 'INTERRUPTED', 'COMPLETED', 'FAILED'],
  ACTIVE: ['INTERRUPTED', 'COMPLETED', 'FAILED'],
  INTERRUPTED: ['RECONNECTING', 'ACTIVE', 'COMPLETED', 'FAILED'],
  RECONNECTING: ['ACTIVE', 'INTERRUPTED', 'COMPLETED', 'FAILED'],
  COMPLETED: [],
  FAILED: [],
};

export interface ConsultationDeliveryRecord {
  id: string;
  consultationId: string;
  roomId: string;
  state: SessionDeliveryState;
  seekerJoinedAt: Date | null;
  practitionerJoinedAt: Date | null;
  interruptedAt: Date | null;
  reconnectCount: number;
  failureReason: string | null;
  privateNotes: string | null;
  endedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConsultationMessageRecord {
  id: string;
  consultationId: string;
  senderAccountId: string;
  senderRole: 'SEEKER' | 'ASTROLOGER' | 'SYSTEM';
  body: string;
  createdAt: Date;
}

export interface ConsultationDeliverableRecord {
  id: string;
  consultationId: string;
  authorPractitionerId: string;
  summary: string;
  recommendations: string;
  remedies: string[];
  isPublished: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type KashiHandoverScope =
  | 'CONCERN_SUMMARY'
  | 'BIRTH_SNAPSHOT'
  | 'RECOMMENDED_QUESTIONS';

export interface KashiHandoverConsentRecord {
  id: string;
  consultationId: string;
  seekerAccountId: string;
  conversationRef: string | null;
  allowedScopes: KashiHandoverScope[];
  summaryExcerpt: string | null;
  grantedAt: Date;
  revokedAt: Date | null;
}
