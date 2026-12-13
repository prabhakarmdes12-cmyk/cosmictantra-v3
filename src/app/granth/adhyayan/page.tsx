'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BookOpen, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import type { AdhyayanJourneySpec } from '@/lib/granth/adhyayan';
import type { AdhyayanEnrollmentDTO } from '@/server/granth/repo';

export default function AdhyayanPage() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [journeys, setJourneys] = useState<AdhyayanJourneySpec[]>([]);
  const [enrollments, setEnrollments] = useState<AdhyayanEnrollmentDTO[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('karma-yoga-7');
  const [reflectionDraft, setReflectionDraft] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v2/granth/adhyayan', { cache: 'no-store' });
      const data = await res.json();
      setSignedIn(Boolean(data.signedIn));
      setJourneys(data.journeys ?? []);
      setEnrollments(data.enrollments ?? []);
    } catch {
      setError('Unable to load Adhyayan journeys right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const activeJourney = journeys.find((j) => j.slug === selectedSlug) ?? journeys[0] ?? null;
  const activeEnrollment = enrollments.find((e) => e.journeySlug === activeJourney?.slug) ?? null;

  const postAction = async (payload: Record<string, unknown>, key: string, successMsg: string) => {
    setBusyKey(key);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/v2/granth/adhyayan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Please sign in to save study progress.');
        return;
      }
      setEnrollments((prev) => {
        const filtered = prev.filter((e) => e.journeySlug !== json.enrollment.journeySlug);
        return [json.enrollment, ...filtered];
      });
      setNotice(successMsg);
    } catch {
      setError('Network error while updating Adhyayan step.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ChitiBadge variant="warning">अध्ययन · Adhyayan Guided Paths</ChitiBadge>
            <ChitiBadge variant="info">Zero Streak Penalties</ChitiBadge>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Structured Scripture &amp; Stotra Study Journeys
          </h1>
          <p className="text-sm max-w-2xl" style={{ color: 'var(--color-text-secondary)' }}>
            Follow daily calm reading slices backed strictly by verified Granth editions. Paused days
            never lock future lessons.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ChitiLinkButton href="/granth/my-study" variant="secondary" size="sm">
            My Study Vault
          </ChitiLinkButton>
          <ChitiLinkButton href="/granth" variant="outline" size="sm">
            ← Granth Library
          </ChitiLinkButton>
        </div>
      </div>

      {!loading && !signedIn && (
        <ChitiAlert
          variant="info"
          title="Explore Freely or Sign In to Save Cross-Device Progress"
          description="All journey lessons open freely below. Sign in via OTP if you want enrollment progress, reflection notes, and gentle reminders synced to your account."
          action={
            <ChitiLinkButton href="/login?next=/granth/adhyayan" variant="primary" size="sm">
              Sign In with OTP
            </ChitiLinkButton>
          }
        />
      )}

      {notice && <ChitiAlert variant="success" title="Saved" description={notice} />}
      {error && <ChitiAlert variant="warning" title="Notice" description={error} />}

      {loading ? (
        <ChitiSkeleton variant="rectangular" height={320} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Journey Selector Cards */}
          <div className="lg:col-span-4 space-y-3">
            {journeys.map((j) => {
              const enr = enrollments.find((e) => e.journeySlug === j.slug);
              const isSelected = activeJourney?.slug === j.slug;
              return (
                <button
                  key={j.slug}
                  type="button"
                  onClick={() => setSelectedSlug(j.slug)}
                  className="w-full text-left p-4 rounded-xl border transition-all space-y-2"
                  style={{
                    background: isSelected
                      ? 'color-mix(in srgb, var(--color-brand-primary) 9%, var(--color-surface-1))'
                      : 'var(--color-surface-1)',
                    borderColor: isSelected ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <ChitiBadge variant="info">{j.level}</ChitiBadge>
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                      {enr ? `${enr.completedDays.length}/${j.durationDays} done` : `${j.durationDays} Days`}
                    </span>
                  </div>
                  <div
                    className="text-base font-bold"
                    style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                  >
                    {j.title}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--color-brand-primary)' }}>
                    {j.titleHi}
                  </div>
                  <p className="text-xs line-clamp-2" style={{ color: 'var(--color-text-secondary)' }}>
                    {j.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Active Journey Syllabus & Reminders */}
          {activeJourney && (
            <div className="lg:col-span-8 space-y-4">
              <ChitiCard variant="elevated" padding="md">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--ct-gold-accent)' }}>
                        {activeJourney.tradition}
                      </div>
                      <h2
                        className="text-xl sm:text-2xl font-bold mt-1"
                        style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                      >
                        {activeJourney.title}
                      </h2>
                      <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                        {activeJourney.summary}
                      </p>
                    </div>

                    {signedIn && !activeEnrollment && (
                      <ChitiButton
                        variant="primary"
                        size="sm"
                        loading={busyKey === `enroll:${activeJourney.slug}`}
                        onClick={() =>
                          void postAction(
                            { journeySlug: activeJourney.slug, action: 'ENROLL' },
                            `enroll:${activeJourney.slug}`,
                            `Enrolled in ${activeJourney.title}.`
                          )
                        }
                      >
                        <Compass size={14} className="mr-1.5" />
                        Enroll in Journey
                      </ChitiButton>
                    )}

                    {activeEnrollment && (
                      <ChitiBadge variant="success">
                        Enrolled · {activeEnrollment.completedDays.length}/{activeJourney.durationDays} Completed
                      </ChitiBadge>
                    )}
                  </div>

                  {/* Reminder Preferences (Opt-in + Quiet Hours) */}
                  {signedIn && (
                    <div
                      className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs"
                      style={{
                        background: 'var(--color-surface-2)',
                        borderColor: 'var(--color-border-subtle)',
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <Bell size={15} style={{ color: 'var(--color-brand-primary)' }} />
                        <div>
                          <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                            Optional Daily Study Reminder
                          </div>
                          <div style={{ color: 'var(--color-text-secondary)' }}>
                            Respects quiet hours ({activeEnrollment?.quietHoursStart || '22:00'}–
                            {activeEnrollment?.quietHoursEnd || '05:30'} IST). Opt out anytime.
                          </div>
                        </div>
                      </div>
                      <ChitiButton
                        size="sm"
                        variant={activeEnrollment?.remindersEnabled ? 'primary' : 'outline'}
                        loading={busyKey === 'reminder'}
                        onClick={() =>
                          void postAction(
                            {
                              journeySlug: activeJourney.slug,
                              action: 'UPDATE_REMINDER',
                              remindersEnabled: !(activeEnrollment?.remindersEnabled ?? false),
                              preferredTimeIst: '07:00',
                              quietHoursStart: '22:00',
                              quietHoursEnd: '05:30',
                            },
                            'reminder',
                            !(activeEnrollment?.remindersEnabled ?? false)
                              ? 'Gentle 07:00 IST study reminder enabled.'
                              : 'Study reminders paused.'
                          )
                        }
                      >
                        {activeEnrollment?.remindersEnabled ? 'Reminders ON (07:00 IST)' : 'Enable 07:00 IST Reminder'}
                      </ChitiButton>
                    </div>
                  )}

                  {/* Daily Steps */}
                  <div className="space-y-3">
                    {activeJourney.steps.map((step) => {
                      const isDone = activeEnrollment?.completedDays.includes(step.dayNumber) ?? false;
                      const noteKey = `${activeJourney.slug}:${step.dayNumber}`;
                      const savedNote = activeEnrollment?.reflectionNotes[String(step.dayNumber)] ?? '';
                      return (
                        <div
                          key={step.dayNumber}
                          className="p-4 rounded-xl border space-y-2.5"
                          style={{
                            background: isDone
                              ? 'color-mix(in srgb, var(--color-status-success) 6%, var(--color-surface-1))'
                              : 'var(--color-surface-1)',
                            borderColor: isDone
                              ? 'var(--color-status-success)'
                              : 'var(--color-border-subtle)',
                          }}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <ChitiBadge variant={isDone ? 'success' : 'info'}>
                                  Day {step.dayNumber}
                                </ChitiBadge>
                                <span className="text-xs font-semibold" style={{ color: 'var(--ct-gold-accent)' }}>
                                  {step.workTitle} · {step.shlokaRange}
                                </span>
                              </div>
                              <h3
                                className="text-base font-bold mt-1"
                                style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                              >
                                {step.title} ({step.titleHi})
                              </h3>
                            </div>

                            <ChitiLinkButton href={step.href} variant="outline" size="sm">
                              <BookOpen size={13} className="mr-1" />
                              Read Text →
                            </ChitiLinkButton>
                          </div>

                          <p className="text-xs italic" style={{ color: 'var(--color-text-secondary)' }}>
                            <Sparkles size={12} className="inline mr-1" />
                            Reflection: {step.reflectionPrompt}
                          </p>

                          {signedIn && (
                            <div className="flex flex-col sm:flex-row gap-2 pt-1 items-stretch sm:items-end">
                              <div className="flex-1">
                                <ChitiInput
                                  label="Private Reflection (Optional)"
                                  placeholder={savedNote || 'Write a personal takeaway...'}
                                  value={reflectionDraft[noteKey] ?? savedNote}
                                  onChange={(e) =>
                                    setReflectionDraft((prev) => ({ ...prev, [noteKey]: e.target.value }))
                                  }
                                />
                              </div>
                              <ChitiButton
                                variant={isDone ? 'secondary' : 'primary'}
                                size="sm"
                                loading={busyKey === `step:${noteKey}`}
                                onClick={() =>
                                  void postAction(
                                    {
                                      journeySlug: activeJourney.slug,
                                      action: 'COMPLETE_DAY',
                                      dayNumber: step.dayNumber,
                                      reflectionNote: reflectionDraft[noteKey] ?? savedNote,
                                    },
                                    `step:${noteKey}`,
                                    `Day ${step.dayNumber} saved to your Adhyayan record.`
                                  )
                                }
                              >
                                <CheckCircle2 size={14} className="mr-1" />
                                {isDone ? 'Update Reflection' : 'Mark Complete'}
                              </ChitiButton>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </ChitiCard>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
