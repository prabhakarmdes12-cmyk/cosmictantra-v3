'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTabs,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function AdminCommerceOperationsPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadCommerce = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/v2/admin/commerce', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.status === 401 || res.status === 403) {
        setAuthError(json?.error || 'Admin access required.');
        return;
      }
      setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCommerce();
  }, [loadCommerce]);

  const runAction = async (kind: 'PAYOUT' | 'REFUND' | 'REVISION', id: string, action?: string) => {
    setBusyKey(`${kind}:${id}`);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/admin/commerce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, id, action }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Operation failed.');
        return;
      }
      setSuccess(`${kind} action completed.`);
      await loadCommerce();
    } catch {
      setError('Network error processing admin action.');
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (authError) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="error" title="Admin Commerce Access Denied" description={authError} />
        <ChitiLinkButton href="/login?next=/admin/commerce" variant="primary">
          Sign in as Admin
        </ChitiLinkButton>
      </div>
    );
  }

  const payouts: any[] = data?.payouts ?? [];
  const bookings: any[] = data?.bookings ?? [];
  const revisions: any[] = data?.pendingRevisions ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Admin Commerce, Payouts &amp; Revisions
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Settle astrologer payout requests, review staged credential edits, and manage refunds.
          </p>
        </div>

        <ChitiLinkButton href="/admin/verification" variant="outline" size="sm">
          Verification Queue
        </ChitiLinkButton>
      </div>

      {error && <ChitiAlert variant="error" title="Commerce Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ChitiStatCard label="Pending Payouts" value={String(payouts.filter((p) => p.status === 'REQUESTED').length)} helperText="Awaiting settlement approval" />
        <ChitiStatCard label="Total Consultations" value={String(bookings.length)} helperText="Platform booking ledger" />
        <ChitiStatCard label="Staged Revisions" value={String(revisions.length)} helperText="Credential updates to verify" />
      </div>

      <ChitiTabs defaultValue="payouts" variant="segmented">
        <ChitiTabs.List aria-label="Admin Commerce Sections">
          <ChitiTabs.Tab value="payouts">Payouts ({payouts.length})</ChitiTabs.Tab>
          <ChitiTabs.Tab value="bookings">Bookings &amp; Refunds ({bookings.length})</ChitiTabs.Tab>
          <ChitiTabs.Tab value="revisions">Profile Revisions ({revisions.length})</ChitiTabs.Tab>
        </ChitiTabs.List>

        <ChitiTabs.Panel value="payouts">
          <div className="space-y-3 pt-4">
            {payouts.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>No payout requests yet.</p>
            ) : (
              payouts.map((p) => (
                <ChitiCard key={p.id} variant="outlined" padding="sm">
                  <ChitiCard.Body>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <span>{p.practitioner?.displayName || p.practitionerId}</span>
                          <ChitiBadge variant={p.status === 'PAID' ? 'success' : p.status === 'REJECTED' ? 'error' : 'warning'}>
                            {p.status}
                          </ChitiBadge>
                        </div>
                        <div>Net: <strong>₹{p.netInr}</strong> (Gross ₹{p.grossInr} − Fee ₹{p.commissionInr}) · {p.destinationSummary}</div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {p.status === 'REQUESTED' && (
                          <ChitiButton size="sm" variant="secondary" loading={busyKey === `PAYOUT:${p.id}`} onClick={() => void runAction('PAYOUT', p.id, 'APPROVE')}>
                            Approve
                          </ChitiButton>
                        )}
                        {(p.status === 'REQUESTED' || p.status === 'APPROVED') && (
                          <ChitiButton size="sm" variant="primary" loading={busyKey === `PAYOUT:${p.id}`} onClick={() => void runAction('PAYOUT', p.id, 'PAID')}>
                            Mark Paid
                          </ChitiButton>
                        )}
                        {p.status === 'REQUESTED' && (
                          <ChitiButton size="sm" variant="destructive" loading={busyKey === `PAYOUT:${p.id}`} onClick={() => void runAction('PAYOUT', p.id, 'REJECT')}>
                            Reject
                          </ChitiButton>
                        )}
                      </div>
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>
              ))
            )}
          </div>
        </ChitiTabs.Panel>

        <ChitiTabs.Panel value="bookings">
          <div className="space-y-3 pt-4">
            {bookings.map((b) => (
              <ChitiCard key={b.id} variant="outlined" padding="sm">
                <ChitiCard.Body>
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        <span>{b.customerName} → {b.practitionerDisplayName}</span>
                        <ChitiBadge variant={b.paymentStatus === 'PAID' ? 'success' : b.paymentStatus === 'REFUNDED' ? 'warning' : 'default'}>
                          {b.status} · {b.paymentStatus}
                        </ChitiBadge>
                      </div>
                      <div>₹{b.amount} · {b.channel} · {new Date(b.scheduledStartAt).toLocaleString()}</div>
                    </div>
                    {b.paymentStatus === 'PAID' && (
                      <ChitiButton
                        size="sm"
                        variant="destructive"
                        loading={busyKey === `REFUND:${b.id}`}
                        onClick={() => void runAction('REFUND', b.id)}
                      >
                        Issue Refund
                      </ChitiButton>
                    )}
                  </div>
                </ChitiCard.Body>
              </ChitiCard>
            ))}
          </div>
        </ChitiTabs.Panel>

        <ChitiTabs.Panel value="revisions">
          <div className="space-y-3 pt-4">
            {revisions.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>No staged credential revisions.</p>
            ) : (
              revisions.map((r) => (
                <ChitiCard key={r.consultantId} variant="outlined" padding="sm">
                  <ChitiCard.Body>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-sm">{r.displayName}</div>
                        <pre className="mt-1">{JSON.stringify(r.pendingRevision)}</pre>
                      </div>
                      <div className="flex gap-2">
                        <ChitiButton size="sm" variant="primary" loading={busyKey === `REVISION:${r.consultantId}`} onClick={() => void runAction('REVISION', r.consultantId, 'APPROVE')}>
                          Approve Revision
                        </ChitiButton>
                        <ChitiButton size="sm" variant="destructive" loading={busyKey === `REVISION:${r.consultantId}`} onClick={() => void runAction('REVISION', r.consultantId, 'REJECT')}>
                          Reject
                        </ChitiButton>
                      </div>
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>
              ))
            )}
          </div>
        </ChitiTabs.Panel>
      </ChitiTabs>
    </div>
  );
}
