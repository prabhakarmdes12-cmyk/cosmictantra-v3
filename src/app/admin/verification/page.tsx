'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiModal,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTable,
  ChitiTextarea,
} from '@chiti/ui';

const FILTER_TABS = ['ALL', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_INFO', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const;

export default function AdminVerificationPage() {
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<'OK' | 'UNAUTHENTICATED' | 'FORBIDDEN'>('OK');
  const [filter, setFilter] = useState<(typeof FILTER_TABS)[number]>('ALL');
  const [applications, setApplications] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [reason, setReason] = useState('');
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = filter === 'ALL' ? '' : `?status=${encodeURIComponent(filter)}`;
      const res = await fetch(`/api/v2/admin/verification${qs}`, { cache: 'no-store' });
      if (res.status === 401) {
        setAuthState('UNAUTHENTICATED');
        return;
      }
      if (res.status === 403) {
        setAuthState('FORBIDDEN');
        return;
      }
      const json = await res.json();
      setAuthState('OK');
      setApplications(json.applications ?? []);
    } catch {
      setError('Failed to fetch verification queue.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleTransition = async (consultantId: string, targetStatus: string) => {
    setActing(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v2/admin/verification/${consultantId}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetStatus, reason }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not update verification status.');
        return;
      }
      setSuccess(`Application transitioned to ${targetStatus}.`);
      setSelected(null);
      setReason('');
      await loadQueue();
    } catch {
      setError('Network error while transitioning verification status.');
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return <ChitiSkeleton variant="rectangular" height={280} />;
  }

  if (authState === 'UNAUTHENTICATED') {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="warning" title="Admin Sign-in Required" description="Sign in with an ADMIN account to review practitioner KYC applications." />
        <Link href="/login">
          <ChitiButton variant="primary">Sign in</ChitiButton>
        </Link>
      </div>
    );
  }

  if (authState === 'FORBIDDEN') {
    return (
      <div className="max-w-lg mx-auto">
        <ChitiAlert
          variant="error"
          title="Forbidden (403)"
          description="Only authorized Admins and Support Operators can access practitioner verification documents."
        />
      </div>
    );
  }

  const submittedCount = applications.filter((a) => a.consultant?.verificationStatus === 'SUBMITTED').length;
  const approvedCount = applications.filter((a) => a.consultant?.verificationStatus === 'APPROVED').length;

  return (
    <div className="space-y-6">
      <div>
        <h1
          className="text-2xl sm:text-3xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
        >
          Admin Practitioner Verification Queue
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          WF17 Governance · Review private KYC documents and grant ASTROLOGER privileges cleanly.
        </p>
      </div>

      {error && <ChitiAlert variant="error" title="Action Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ChitiStatCard label="Total Shown" value={String(applications.length)} />
        <ChitiStatCard label="Awaiting Review" value={String(submittedCount)} trend="up" />
        <ChitiStatCard label="Approved" value={String(approvedCount)} />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <ChitiButton
            key={tab}
            variant={filter === tab ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter(tab)}
          >
            {tab}
          </ChitiButton>
        ))}
      </div>

      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Body>
          {applications.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              No applications in this queue filter.
            </p>
          ) : (
            <ChitiTable striped hoverable>
              <ChitiTable.Header>
                <ChitiTable.Row>
                  <ChitiTable.Head>Applicant</ChitiTable.Head>
                  <ChitiTable.Head>City &amp; Tradition</ChitiTable.Head>
                  <ChitiTable.Head>Docs</ChitiTable.Head>
                  <ChitiTable.Head>Status</ChitiTable.Head>
                  <ChitiTable.Head>Action</ChitiTable.Head>
                </ChitiTable.Row>
              </ChitiTable.Header>
              <ChitiTable.Body>
                {applications.map((bundle) => {
                  const c = bundle.consultant;
                  return (
                    <ChitiTable.Row key={c.id}>
                      <ChitiTable.Cell>
                        <div className="font-semibold">{c.fullName}</div>
                        <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                          {c.displayName}
                        </div>
                      </ChitiTable.Cell>
                      <ChitiTable.Cell>
                        {c.city} · {c.tradition || '—'}
                      </ChitiTable.Cell>
                      <ChitiTable.Cell>{bundle.documents?.length ?? 0}</ChitiTable.Cell>
                      <ChitiTable.Cell>
                        <ChitiBadge variant={c.verificationStatus === 'APPROVED' ? 'success' : 'info'}>
                          {c.verificationStatus}
                        </ChitiBadge>
                      </ChitiTable.Cell>
                      <ChitiTable.Cell>
                        <ChitiButton
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setSelected(bundle);
                            setReason('');
                          }}
                        >
                          Review
                        </ChitiButton>
                      </ChitiTable.Cell>
                    </ChitiTable.Row>
                  );
                })}
              </ChitiTable.Body>
            </ChitiTable>
          )}
        </ChitiCard.Body>
      </ChitiCard>

      <ChitiModal open={Boolean(selected)} onClose={() => setSelected(null)} size="lg">
        <ChitiModal.Header
          title={`Review: ${selected?.consultant?.fullName ?? ''}`}
          description={`Status: ${selected?.consultant?.verificationStatus ?? ''} · Experience: ${selected?.consultant?.yearsExperience ?? 0} yrs`}
          onClose={() => setSelected(null)}
        />
        <ChitiModal.Body>
          {selected && (
            <div className="space-y-4 text-sm">
              <div>
                <strong>Qualifications:</strong> {selected.consultant.qualifications || '—'}
              </div>
              <div>
                <strong>Biography:</strong> {selected.consultant.biography || '—'}
              </div>
              <div>
                <strong>Documents:</strong>
                <ul className="mt-1 space-y-1">
                  {(selected.documents ?? []).map((doc: any) => (
                    <li key={doc.id} className="flex items-center justify-between gap-2 text-xs">
                      <span>
                        {doc.docType} — {doc.originalFileName}
                      </span>
                      <a href={doc.downloadUrl} target="_blank" rel="noreferrer">
                        <ChitiButton variant="secondary" size="sm">Open Private Doc</ChitiButton>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <ChitiTextarea
                label="Review Decision Note / Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Required for Reject, Needs Info, or Suspend decisions..."
              />
            </div>
          )}
        </ChitiModal.Body>
        <ChitiModal.Footer>
          {selected && (
            <div className="flex flex-wrap gap-2">
              {selected.consultant.verificationStatus === 'SUBMITTED' && (
                <ChitiButton
                  variant="secondary"
                  disabled={acting}
                  onClick={() => void handleTransition(selected.consultant.id, 'UNDER_REVIEW')}
                >
                  Mark Under Review
                </ChitiButton>
              )}
              {(selected.consultant.verificationStatus === 'SUBMITTED' ||
                selected.consultant.verificationStatus === 'UNDER_REVIEW' ||
                selected.consultant.verificationStatus === 'SUSPENDED') && (
                <ChitiButton
                  variant="primary"
                  disabled={acting}
                  onClick={() => void handleTransition(selected.consultant.id, 'APPROVED')}
                >
                  Approve Astrologer
                </ChitiButton>
              )}
              {(selected.consultant.verificationStatus === 'SUBMITTED' ||
                selected.consultant.verificationStatus === 'UNDER_REVIEW') && (
                <>
                  <ChitiButton
                    variant="outline"
                    disabled={acting}
                    onClick={() => void handleTransition(selected.consultant.id, 'NEEDS_INFO')}
                  >
                    Needs Info
                  </ChitiButton>
                  <ChitiButton
                    variant="destructive"
                    disabled={acting}
                    onClick={() => void handleTransition(selected.consultant.id, 'REJECTED')}
                  >
                    Reject
                  </ChitiButton>
                </>
              )}
              {selected.consultant.verificationStatus === 'APPROVED' && (
                <ChitiButton
                  variant="destructive"
                  disabled={acting}
                  onClick={() => void handleTransition(selected.consultant.id, 'SUSPENDED')}
                >
                  Suspend
                </ChitiButton>
              )}
            </div>
          )}
        </ChitiModal.Footer>
      </ChitiModal>
    </div>
  );
}
