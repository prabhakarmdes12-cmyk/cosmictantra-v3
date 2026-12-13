'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiSkeleton,
  ChitiTextarea,
} from '@chiti/ui';

export default function AstrologerSessionsPage() {
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<'OK' | 'UNAUTHENTICATED' | 'FORBIDDEN'>('OK');
  const [sessions, setSessions] = useState<any[]>([]);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v2/astrologer/sessions', { cache: 'no-store' });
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
      setSessions(json.sessions ?? []);
    } catch {
      setError('Unable to load practitioner consultation queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const transitionSession = async (
    bookingId: string,
    nextStatus: 'IN_CONSULTATION' | 'COMPLETED'
  ) => {
    setBusyId(bookingId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v2/astrologer/sessions/${bookingId}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nextStatus,
          practitionerNotes: notesById[bookingId],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not update session.');
        return;
      }
      setSuccess(`Session moved to ${nextStatus}.`);
      await loadSessions();
    } catch {
      setError('Network error updating session.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (authState === 'UNAUTHENTICATED') {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="warning" title="Practitioner Sign-in Required" description="Sign in with your verified ASTROLOGER account." />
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
          description="Only Admin-approved verified Astrologers can access consultation delivery."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1
          className="text-2xl sm:text-3xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
        >
          Practitioner Consultation Workbench
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Shows only server-verified PAID bookings assigned to your verified practice.
        </p>
      </div>

      {error && <ChitiAlert variant="error" title="Session Error" description={error} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} />}

      {sessions.length === 0 ? (
        <ChitiCard variant="outlined" padding="lg">
          <ChitiCard.Header
            title="No confirmed paid sessions yet"
            description="Paid consultations booked on your public profile appear here automatically after Razorpay verification."
          />
        </ChitiCard>
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => (
            <ChitiCard key={s.id} variant="elevated" padding="md">
              <ChitiCard.Header
                title={`${s.customerName} · ${s.channel}`}
                description={`Slot: ${new Date(s.scheduledStartAt).toLocaleString()} · Birth: ${String(s.birthDate).slice(0, 10)} ${s.birthTime} (${s.birthCity})`}
                action={<ChitiBadge variant={s.status === 'COMPLETED' ? 'success' : 'info'}>{s.status}</ChitiBadge>}
              />
              <ChitiCard.Body>
                <div className="space-y-3 text-sm">
                  <div><strong>Question:</strong> {s.customerQuestion}</div>
                  {s.calculationSnapshot && (
                    <div className="p-2.5 rounded-lg text-xs" style={{ background: 'var(--color-surface-2)' }}>
                      Lagna: <strong>{s.calculationSnapshot.lagna?.rashiName}</strong> · Moon:{' '}
                      <strong>{s.calculationSnapshot.moon?.rashiName}</strong> · Dasha:{' '}
                      <strong>
                        {s.calculationSnapshot.dasha?.currentMahadasha} /{' '}
                        {s.calculationSnapshot.dasha?.currentAntardasha}
                      </strong>
                    </div>
                  )}
                  <ChitiTextarea
                    label="Consultation Guidance Notes"
                    value={notesById[s.id] ?? s.practitionerNotes ?? ''}
                    onChange={(e) => setNotesById((p) => ({ ...p, [s.id]: e.target.value }))}
                    disabled={s.status === 'COMPLETED'}
                  />
                </div>
              </ChitiCard.Body>
              <ChitiCard.Footer>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/sessions/${s.id}`}>
                    <ChitiButton variant="secondary" size="sm">
                      Open Live Workspace
                    </ChitiButton>
                  </Link>
                  {s.status === 'PAYMENT_VERIFIED' && (
                    <ChitiButton
                      variant="primary"
                      size="sm"
                      loading={busyId === s.id}
                      onClick={() => void transitionSession(s.id, 'IN_CONSULTATION')}
                    >
                      Start Consultation
                    </ChitiButton>
                  )}
                  {s.status === 'IN_CONSULTATION' && (
                    <ChitiButton
                      variant="primary"
                      size="sm"
                      loading={busyId === s.id}
                      onClick={() => void transitionSession(s.id, 'COMPLETED')}
                    >
                      Complete Session
                    </ChitiButton>
                  )}
                </div>
              </ChitiCard.Footer>
            </ChitiCard>
          ))}
        </div>
      )}
    </div>
  );
}
