export type ReportOrderStatus =
  | 'PAYMENT_PENDING'
  | 'PAYMENT_VERIFIED'
  | 'GENERATING'
  | 'READY'
  | 'FAILED'
  | 'REFUNDED';

export type PaidReportType = 'KUNDLI_MASTER' | 'VARSHAPHAL_ANNUAL' | 'MILAN_DOSSIER';

export interface ReportProductRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  reportType: PaidReportType;
  priceInr: number;
  reportMode: 'SCHOLAR' | 'PANDIT' | 'CLIENT';
  localesSupported: string[];
  features: string[];
  isActive: boolean;
  createdAt: Date;
}

export interface ReportOrderRecord {
  id: string;
  productId: string;
  seekerAccountId: string;
  personId: string | null;
  partnerPersonId: string | null;
  subjectName: string;
  birthPayloadJson: string;
  locale: 'en' | 'hi' | 'hi-en';
  amountInr: number;
  paymentStatus: 'PENDING' | 'PAID' | 'REFUNDED';
  status: ReportOrderStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  storageKey: string | null;
  fileName: string | null;
  sha256: string | null;
  pageCount: number | null;
  errorMessage: string | null;
  retryCount: number;
  paidAt: Date | null;
  generatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
