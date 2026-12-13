import crypto from 'node:crypto';

export interface RazorpayRuntimeSecrets {
  mode: 'LIVE' | 'TEST';
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export function getRazorpayV2Secrets(): RazorpayRuntimeSecrets | null {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return {
      mode: 'LIVE',
      keyId: process.env.RAZORPAY_KEY_ID,
      keySecret: process.env.RAZORPAY_KEY_SECRET,
      webhookSecret:
        process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET,
    };
  }

  // Only allow test-mode signing when not in production (unless explicitly enabled for staging)
  if (process.env.NODE_ENV !== 'production' && process.env.CT_REQUIRE_RAZORPAY !== 'true') {
    return {
      mode: 'TEST',
      keyId: process.env.CT_TEST_RAZORPAY_KEY_ID || 'rzp_test_cosmictantra_local',
      keySecret:
        process.env.CT_TEST_RAZORPAY_SECRET || 'dev-only-razorpay-key-secret-do-not-use-in-prod',
      webhookSecret:
        process.env.RAZORPAY_WEBHOOK_SECRET || 'dev-only-razorpay-secret-do-not-use-in-prod',
    };
  }

  return null;
}

export interface CreatedRazorpayOrder {
  orderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId: string;
  mode: 'LIVE' | 'TEST';
}

export async function createRazorpayV2Order(input: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<CreatedRazorpayOrder | null> {
  const cfg = getRazorpayV2Secrets();
  if (!cfg) return null;

  if (cfg.mode === 'TEST') {
    return {
      orderId: `order_test_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
      amountPaise: input.amountPaise,
      currency: 'INR',
      keyId: cfg.keyId,
      mode: 'TEST',
    };
  }

  const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: 'INR',
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
    }),
  });

  if (!response.ok) {
    throw new Error(`Razorpay order API failed with HTTP ${response.status}`);
  }

  const json = (await response.json()) as { id: string; amount: number };
  return {
    orderId: json.id,
    amountPaise: json.amount,
    currency: 'INR',
    keyId: cfg.keyId,
    mode: 'LIVE',
  };
}

export function verifyRazorpayPaymentHmac(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const cfg = getRazorpayV2Secrets();
  if (!cfg || !input.orderId || !input.paymentId || !input.signature) return false;

  const expected = crypto
    .createHmac('sha256', cfg.keySecret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest('hex');

  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(input.signature.trim(), 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyRazorpayWebhookHmac(rawBody: string, signatureHeader: string | null): boolean {
  const cfg = getRazorpayV2Secrets();
  if (!cfg || !signatureHeader) return false;

  const expected = crypto
    .createHmac('sha256', cfg.webhookSecret)
    .update(rawBody)
    .digest('hex');

  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader.trim(), 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Server test-helper for signing simulated Razorpay callbacks inside automated verification suites. */
export function signTestPaymentForNonProd(orderId: string, paymentId: string): string | null {
  const cfg = getRazorpayV2Secrets();
  if (!cfg || cfg.mode !== 'TEST') return null;
  return crypto
    .createHmac('sha256', cfg.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}
