'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTable,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function AstrologerEarningsPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const [bankHolder, setBankHolder] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadEarnings = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/v2/astrologer/earnings', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setAuthError(json?.error || 'Sign in as an Astrologer to view earnings & payouts.');
        return;
      }
      setData(json);
      if (json.bankSummary) {
        setBankHolder(json.bankSummary.accountHolder || '');
        setIfsc(json.bankSummary.ifsc || '');
        setUpiId(json.bankSummary.upiId || '');
      }
      if (json.availableNetInr > 0) {
        setPayoutAmount(String(json.availableNetInr));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEarnings();
  }, [loadEarnings]);

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/astrologer/earnings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankAccountHolder: bankHolder,
          bankIfsc: ifsc,
          accountNumber,
          upiId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not save Bank KYC details.');
        return;
      }
      setSuccess('Bank & UPI payout details saved.');
      setAccountNumber('');
      await loadEarnings();
    } catch {
      setError('Network error saving Bank KYC.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPayout = async () => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/astrologer/earnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountNetInr: Number(payoutAmount) || undefined }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not request payout.');
        return;
      }
      setSuccess(`Payout request of ₹${json.payout.netInr} submitted for Admin approval.`);
      await loadEarnings();
    } catch {
      setError('Network error requesting payout.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (authError) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="warning" title="Practitioner Access Required" description={authError} />
        <ChitiLinkButton href="/astrologer/apply" variant="primary">
          Go to Onboarding
        </ChitiLinkButton>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Earnings, Ledger &amp; Payouts
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Transparent 85% practitioner earnings share ({data.commissionRatePercent}% platform fee) on completed paid sessions.
          </p>
        </div>

        <ChitiLinkButton href="/astrologer/sessions" variant="outline" size="sm">
          Back to Sessions
        </ChitiLinkButton>
      </div>

      {error && <ChitiAlert variant="error" title="Earnings Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ChitiStatCard label="Gross Settled" value={`₹${data.grossEarnedInr}`} helperText={`${data.completedSessions.length} completed paid sessions`} />
        <ChitiStatCard label={`Platform Fee (${data.commissionRatePercent}%)`} value={`₹${data.totalCommissionInr}`} helperText="Tech, RTC & Razorpay ops" />
        <ChitiStatCard label="Net Earned" value={`₹${data.netEarnedInr}`} helperText="Total practitioner share" />
        <ChitiStatCard label="Available to Withdraw" value={`₹${data.availableNetInr}`} helperText={data.bankKycConfigured ? 'Bank KYC ready' : 'Add Bank KYC below'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bank KYC & Withdrawal */}
        <div className="lg:col-span-5 space-y-4">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header
              title="Payout Bank KYC"
              description={
                data.bankSummary
                  ? `Active: ${data.bankSummary.accountHolder} · ****${data.bankSummary.accountLast4} (${data.bankSummary.ifsc})`
                  : 'Enter your bank account and IFSC code to enable payouts.'
              }
              action={<ChitiBadge variant={data.bankKycConfigured ? 'success' : 'warning'}>{data.bankKycConfigured ? 'Verified Format' : 'Missing'}</ChitiBadge>}
            />
            <ChitiCard.Body>
              <form onSubmit={handleSaveBank} className="space-y-3">
                <ChitiInput label="Account Holder Name" value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} required />
                <ChitiInput label="Bank IFSC Code" placeholder="SBIN0001234" value={ifsc} onChange={(e) => setIfsc(e.target.value)} required />
                <ChitiInput label="Account Number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} required />
                <ChitiInput label="UPI ID (Optional)" placeholder="acharya@upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
                <ChitiButton type="submit" variant="secondary" loading={busy}>
                  Save Bank Details
                </ChitiButton>
              </form>
            </ChitiCard.Body>
          </ChitiCard>

          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header title="Request Payout" description="Admin processes settlements to your verified bank account." />
            <ChitiCard.Body>
              <div className="space-y-3">
                <ChitiInput
                  label="Withdrawal Amount (INR)"
                  type="number"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                />
                <ChitiButton
                  variant="primary"
                  disabled={!data.bankKycConfigured || data.availableNetInr <= 0 || busy}
                  loading={busy}
                  onClick={handleRequestPayout}
                >
                  Request Payout (Max ₹{data.availableNetInr})
                </ChitiButton>
              </div>
            </ChitiCard.Body>
          </ChitiCard>
        </div>

        {/* Payout History */}
        <div className="lg:col-span-7">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header title="Payout History" description="Server-authoritative settlement records." />
            <ChitiCard.Body>
              {(data.payouts ?? []).length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                  No payout requests submitted yet.
                </p>
              ) : (
                <ChitiTable striped>
                  <ChitiTable.Header>
                    <ChitiTable.Row>
                      <ChitiTable.Head>Requested</ChitiTable.Head>
                      <ChitiTable.Head>Net Payout</ChitiTable.Head>
                      <ChitiTable.Head>Destination</ChitiTable.Head>
                      <ChitiTable.Head>Status</ChitiTable.Head>
                    </ChitiTable.Row>
                  </ChitiTable.Header>
                  <ChitiTable.Body>
                    {data.payouts.map((p: any) => (
                      <ChitiTable.Row key={p.id}>
                        <ChitiTable.Cell>{new Date(p.requestedAt).toLocaleDateString()}</ChitiTable.Cell>
                        <ChitiTable.Cell>₹{p.netInr}</ChitiTable.Cell>
                        <ChitiTable.Cell>{p.destinationSummary}</ChitiTable.Cell>
                        <ChitiTable.Cell>
                          <ChitiBadge variant={p.status === 'PAID' ? 'success' : p.status === 'REJECTED' ? 'error' : 'info'}>
                            {p.status}
                          </ChitiBadge>
                        </ChitiTable.Cell>
                      </ChitiTable.Row>
                    ))}
                  </ChitiTable.Body>
                </ChitiTable>
              )}
            </ChitiCard.Body>
          </ChitiCard>
        </div>
      </div>
    </div>
  );
}
