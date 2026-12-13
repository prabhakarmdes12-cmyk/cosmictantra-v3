export type ConsultationChannel = 'VIDEO' | 'AUDIO' | 'CHAT';

export type PaymentOrderStatus = 'CREATED' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED';

export type BookingLifecycleStatus =
  | 'PAYMENT_PENDING'
  | 'PAYMENT_VERIFIED'
  | 'IN_CONSULTATION'
  | 'COMPLETED'
  | 'CANCELLED';

export interface FeeBreakdown {
  baseInr: number;
  platformFeeInr: number;
  gstInr: number;
  totalInr: number;
  totalPaise: number;
}

export interface BookingSlotOption {
  slotId: string;
  startIso: string;
  endIso: string;
  label: string;
}

export interface ConsultationBookingRecord {
  id: string;
  publicId: string;
  practitionerId: string;
  practitionerDisplayName: string;
  seekerAccountId: string;
  pjosPersonId: string | null;
  channel: ConsultationChannel;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  durationMinutes: number;
  status: BookingLifecycleStatus;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  customerQuestion: string;
  birthDate: Date;
  birthTime: string;
  birthCity: string;
  birthLat: number;
  birthLon: number;
  timezone: number;
  amount: number;
  paymentProvider: string;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  calculationSnapshot: unknown;
  practitionerNotes: string | null;
  cancellationReason: string | null;
  connectedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConsultationPaymentRecord {
  id: string;
  consultationId: string;
  provider: 'RAZORPAY';
  providerOrderId: string;
  providerPaymentId: string | null;
  amountPaise: number;
  currency: string;
  status: PaymentOrderStatus;
  signatureVerified: boolean;
  verifiedAt: Date | null;
  verifiedVia: 'CLIENT_VERIFY' | 'WEBHOOK' | null;
  createdAt: Date;
  updatedAt: Date;
}
