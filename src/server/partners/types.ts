import type { PractitionerVerificationStatus } from '@/server/practitioners/types';

export type PartnerVerificationDocType =
  | 'TRUST_REGISTRATION'
  | 'TEMPLE_AUTHORIZATION'
  | 'PRIEST_ID'
  | 'PAN'
  | 'BANK_PROOF';

export const PARTNER_DOC_TYPES: readonly PartnerVerificationDocType[] = [
  'TRUST_REGISTRATION',
  'TEMPLE_AUTHORIZATION',
  'PRIEST_ID',
  'PAN',
  'BANK_PROOF',
];

export type PujaOrderStatus =
  | 'PAYMENT_PENDING'
  | 'PAYMENT_VERIFIED'
  | 'SANKALPA_QUEUED'
  | 'IN_RITUAL'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface SpiritualPartnerRecord {
  id: string;
  accountId: string;
  templeName: string;
  slug: string;
  deity: string;
  tradition: string | null;
  city: string;
  state: string;
  trustRegNumber: string | null;
  priestName: string;
  phone: string;
  email: string | null;
  description: string | null;
  imageUrl: string;
  verificationStatus: PractitionerVerificationStatus;
  isVerified: boolean;
  isActive: boolean;
  rejectionReason: string | null;
  verifiedByAccountId: string | null;
  verifiedAt: Date | null;
  bankAccountHolder: string | null;
  bankIfsc: string | null;
  bankAccountLast4: string | null;
  upiId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PartnerDocRecord {
  id: string;
  partnerId: string;
  docType: PartnerVerificationDocType;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  sha256: string;
  uploadedByAccountId: string;
  reviewStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  reviewNote: string | null;
  createdAt: Date;
}

export interface SanitizedPartnerDoc {
  id: string;
  partnerId: string;
  docType: PartnerVerificationDocType;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  reviewStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  reviewNote: string | null;
  createdAt: string;
  downloadUrl: string;
}

export interface PujaServiceRecord {
  id: string;
  partnerId: string;
  title: string;
  deity: string;
  category: string;
  tithiRule: string;
  durationLabel: string;
  priceInr: number;
  includedSamagri: boolean;
  prasadShippingIncluded: boolean;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PujaOrderRecord {
  id: string;
  partnerId: string;
  serviceId: string;
  seekerAccountId: string;
  pjosPersonId: string | null;
  devoteeName: string;
  gotra: string | null;
  birthNakshatra: string | null;
  birthRashi: string | null;
  sankalpaIntention: string;
  preferredDate: string;
  prasadAddress: string | null;
  amountInr: number;
  platformFeeInr: number;
  partnerNetInr: number;
  paymentStatus: 'PENDING' | 'PAID' | 'REFUNDED';
  status: PujaOrderStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PujaFulfillmentProofRecord {
  id: string;
  orderId: string;
  partnerId: string;
  priestNote: string;
  performedAtIst: string;
  prasadTrackingCode: string | null;
  storageKey: string;
  mimeType: string;
  originalFileName: string;
  sha256: string;
  createdAt: Date;
}
