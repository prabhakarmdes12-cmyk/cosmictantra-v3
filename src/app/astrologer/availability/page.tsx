'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Plus, Trash2, Zap } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
  ChitiSkeleton,
  ChitiToggle,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

const DAYS = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' },
];

export default function AstrologerAvailabilityPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAvailableNow, setIsAvailableNow] = useState(false);
  const [expressPriceInr, setExpressPriceInr] = useState('351');
  const [weeklySlots, setWeeklySlots] = useState<Array<{ dayOfWeek: number; startTimeIst: string; endTimeIst: string }>>([]);

  const [newDay, setNewDay] = useState('1');
  const [newStart, setNewStart] = useState('10:00');
  const [newEnd, setNewEnd] = useState('13:00');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAvailability = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/v2/astrologer/availability', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        setAuthError(json?.error || 'Sign in with an Astrologer account to manage availability.');
        return;
      }
      setIsAvailableNow(Boolean(json.isAvailableNow));
      if (json.expressPriceInr) setExpressPriceInr(String(json.expressPriceInr));
      setWeeklySlots(
        (json.weeklySlots ?? []).map((s: any) => ({
          dayOfWeek: s.dayOfWeek,
          startTimeIst: s.startTimeIst,
          endTimeIst: s.endTimeIst,
        }))
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  const handleSave = async (nextAvailableNow?: boolean) => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch('/api/v2/astrologer/availability', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isAvailableNow: nextAvailableNow !== undefined ? nextAvailableNow : isAvailableNow,
          expressPriceInr: Number(expressPriceInr) || 351,
          weeklySlots,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not update availability.');
        return;
      }
      setIsAvailableNow(Boolean(json.isAvailableNow));
      setWeeklySlots(
        (json.weeklySlots ?? []).map((s: any) => ({
          dayOfWeek: s.dayOfWeek,
          startTimeIst: s.startTimeIst,
          endTimeIst: s.endTimeIst,
        }))
      );
      setMessage('Availability & express queue settings saved.');
    } catch {
      setError('Network error saving availability.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRule = () => {
    if (newStart >= newEnd) {
      setError('Start time must be earlier than end time.');
      return;
    }
    setError(null);
    setWeeklySlots((prev) => [
      ...prev,
      { dayOfWeek: Number(newDay), startTimeIst: newStart, endTimeIst: newEnd },
    ]);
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
            Availability &amp; Express Consultations
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Configure your weekly IST consultation hours or go online immediately for Seekers.
          </p>
        </div>

        <ChitiLinkButton href="/astrologer/sessions" variant="outline" size="sm">
          Back to My Sessions
        </ChitiLinkButton>
      </div>

      {error && <ChitiAlert variant="error" title="Availability Error" description={error} onDismiss={() => setError(null)} />}
      {message && <ChitiAlert variant="success" title="Saved" description={message} onDismiss={() => setMessage(null)} />}

      {/* Express "Available Now" Card */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Express Consultations (Available Now)"
          description="Turn this ON when you are ready to take immediate consultations starting within 5 minutes."
          action={
            <ChitiBadge variant={isAvailableNow ? 'success' : 'default'}>
              {isAvailableNow ? 'Live Online' : 'Offline'}
            </ChitiBadge>
          }
        />
        <ChitiCard.Body>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-3">
              <Zap size={18} style={{ color: 'var(--color-brand-primary)' }} />
              <ChitiToggle
                label={isAvailableNow ? 'Online for Express Sessions' : 'Offline for Express Sessions'}
                checked={isAvailableNow}
                onChange={(checked) => {
                  setIsAvailableNow(checked);
                  void handleSave(checked);
                }}
              />
            </div>

            <div className="w-48">
              <ChitiInput
                label="Express Fee Hint (INR)"
                type="number"
                value={expressPriceInr}
                onChange={(e) => setExpressPriceInr(e.target.value)}
              />
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Weekly IST Rules */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Weekly Recurring IST Windows"
          description="Public booking slots are generated directly from these rules (empty uses platform default hours)."
        />
        <ChitiCard.Body>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <ChitiSelect label="Day of Week" value={newDay} onChange={setNewDay} options={DAYS} />
              <ChitiInput label="Start Time (IST)" type="time" value={newStart} onChange={(e) => setNewStart(e.target.value)} />
              <ChitiInput label="End Time (IST)" type="time" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} />
              <ChitiButton type="button" variant="secondary" onClick={handleAddRule}>
                <Plus size={14} className="mr-1" /> Add Window
              </ChitiButton>
            </div>

            {weeklySlots.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                No custom weekly rules yet. Add windows above to customize your booking calendar.
              </p>
            ) : (
              <div className="space-y-2">
                {weeklySlots.map((rule, idx) => (
                  <div
                    key={`${rule.dayOfWeek}-${rule.startTimeIst}-${idx}`}
                    className="p-2.5 rounded-lg flex items-center justify-between text-xs"
                    style={{
                      background: 'var(--color-surface-2)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2 font-semibold">
                      <Clock size={14} style={{ color: 'var(--color-brand-primary)' }} />
                      {DAYS[rule.dayOfWeek]?.label} · {rule.startTimeIst} – {rule.endTimeIst} IST
                    </span>
                    <ChitiButton
                      size="sm"
                      variant="ghost"
                      onClick={() => setWeeklySlots((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </ChitiButton>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ChitiCard.Body>
        <ChitiCard.Footer>
          <ChitiButton variant="primary" loading={saving} onClick={() => void handleSave()}>
            Save Weekly Schedule
          </ChitiButton>
        </ChitiCard.Footer>
      </ChitiCard>
    </div>
  );
}
