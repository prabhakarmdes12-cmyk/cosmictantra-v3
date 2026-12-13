'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ChitiAlert, ChitiBadge, ChitiButton, ChitiCard, ChitiInput, ChitiSkeleton } from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function AdminPartnersPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/v2/admin/partners', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.status === 401 || res.status === 403) {
        setAuthError(json?.error || 'Admin access required.');
        return;
      }
      setApplications(json?.applications ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const transition = async (partnerId: string, targetStatus: string) => {
    setBusyId(partnerId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v2/admin/partners/${partnerId}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetStatus, reason: reasons[partnerId] || '' }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Transition failed.');
      } else {
        setSuccess(`Temple moved to ${targetStatus}.`);
        await loadQueue();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (authError) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="error" title="Admin Access Required" description={authError} />
        <ChitiLinkButton href="/login?next=/admin/partners" variant="primary">
          Sign in as Admin
        </ChitiLinkButton>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Temple Partner Verification Queue
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Inspect temple trust &amp; authorization records and approve verified shrines (BR13).
          </p>
        </div>
        <ChitiLinkButton href="/admin/verification" variant="outline" size="sm">
          Astrologer Verification Queue
        </ChitiLinkButton>
      </div>

      {error && <ChitiAlert variant="error" title="Action Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      {applications.length === 0 ? (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header title="No Temple Applications Yet" description="Applications submitted via /partner/apply appear here." />
        </ChitiCard>
      ) : (
        <div className="space-y-4">
          {applications.map((item) => {
            const p = item.partner;
            const docs = item.documents ?? [];
            return (
              <ChitiCard key={p.id} variant="outlined" padding="md">
                <ChitiCard.Header
                  title={`${p.templeName || 'Unnamed Temple'} (${p.deity})`}
                  description={`${p.city}, ${p.state} · Priest: ${p.priestName} · Trust Reg: ${p.trustRegNumber || 'N/A'}`}
                  action={<ChitiBadge variant={p.verificationStatus === 'APPROVED' ? 'success' : 'warning'}>{p.verificationStatus}</ChitiBadge>}
                />
                <ChitiCard.Body>
                  <div className="space-y-3 text-xs">
                    <div className="flex flex-wrap gap-2">
                      {docs.map((d: any) => (
                        <a
                          key={d.id}
                          href={d.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded border underline"
                          style={{ borderColor: 'var(--color-border-subtle)' }}
                        >
                          {d.docType}: {d.originalFileName}
                        </a>
                      ))}
                    </div>

                    <ChitiInput
                      label="Review Reason / Audit Note (Required for Needs Info / Reject / Suspend)"
                      value={reasons[p.id] ?? ''}
                      onChange={(e) => setReasons((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    />
                  </div>
                </ChitiCard.Body>
                <ChitiCard.Footer>
                  <div className="flex flex-wrap gap-2">
                    <ChitiButton size="sm" variant="primary" disabled={busyId === p.id} onClick={() => void transition(p.id, 'APPROVED')}>
                      Approve Temple
                    </ChitiButton>
                    <ChitiButton size="sm" variant="outline" disabled={busyId === p.id} onClick={() => void transition(p.id, 'NEEDS_INFO')}>
                      Needs Info
                    </ChitiButton>
                    <ChitiButton size="sm" variant="secondary" disabled={busyId === p.id} onClick={() => void transition(p.id, 'REJECTED')}>
                      Reject
                    </ChitiButton>
                  </div>
                </ChitiCard.Footer>
              </ChitiCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
