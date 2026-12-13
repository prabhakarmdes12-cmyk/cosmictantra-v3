'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSkeleton,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function AstrologerProfileEditorPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [consultant, setConsultant] = useState<any>(null);

  const [displayName, setDisplayName] = useState('');
  const [biography, setBiography] = useState('');
  const [languagesCsv, setLanguagesCsv] = useState('');
  const [expertiseCsv, setExpertiseCsv] = useState('');
  const [pricePerSession, setPricePerSession] = useState('501');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [fullName, setFullName] = useState('');
  const [qualifications, setQualifications] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/v2/astrologer/profile', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.consultant) {
        setAuthError(json?.error || 'Sign in as an approved Astrologer to manage your public profile.');
        return;
      }
      const c = json.consultant;
      setConsultant(c);
      setDisplayName(c.displayName || '');
      setBiography(c.biography || '');
      setLanguagesCsv((c.languages ?? []).join(', '));
      setExpertiseCsv((c.expertise ?? []).join(', '));
      setPricePerSession(String(c.pricePerSession || 501));
      setDurationMinutes(String(c.durationMinutes || 30));
      setFullName(c.fullName || '');
      setQualifications(c.qualifications || '');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/astrologer/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          biography,
          languages: languagesCsv.split(',').map((s) => s.trim()).filter(Boolean),
          expertise: expertiseCsv.split(',').map((s) => s.trim()).filter(Boolean),
          pricePerSession: Number(pricePerSession) || 501,
          durationMinutes: Number(durationMinutes) || 30,
          fullName,
          qualifications,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not update profile.');
        return;
      }
      setConsultant(json.consultant);
      setSuccess(
        json.revisionStaged
          ? 'Public bio & pricing updated live! Legal name/qualification changes are staged for Admin review without taking your profile offline.'
          : 'Public profile & pricing updated live.'
      );
    } catch {
      setError('Network error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={260} />;

  if (authError) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="warning" title="Practitioner Access Required" description={authError} />
        <ChitiLinkButton href="/astrologer/apply" variant="primary">
          Open Onboarding Application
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
            Public Profile &amp; Consultation Services
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Manage how seekers discover you. Sensitive credential changes stage safely for Admin check.
          </p>
        </div>

        <ChitiLinkButton href={`/astrologers/${consultant.id}`} variant="outline" size="sm">
          Preview Public Profile
        </ChitiLinkButton>
      </div>

      {consultant?.pendingRevision && (
        <ChitiAlert
          variant="info"
          title="Credential Revision Staged for Review"
          description="Your currently approved profile remains bookable while our team reviews your updated legal name or qualifications."
        />
      )}

      {error && <ChitiAlert variant="error" title="Update Issue" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Profile Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Live Listing & Credentials"
          action={<ChitiBadge variant="success">{consultant.verificationStatus}</ChitiBadge>}
        />
        <ChitiCard.Body>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ChitiInput
                label="Public Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
              <ChitiInput
                label="Consultation Fee (INR)"
                type="number"
                value={pricePerSession}
                onChange={(e) => setPricePerSession(e.target.value)}
                required
              />
              <ChitiInput
                label="Session Duration (Minutes)"
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
              <ChitiInput
                label="Languages (comma-separated)"
                value={languagesCsv}
                onChange={(e) => setLanguagesCsv(e.target.value)}
              />
              <ChitiInput
                label="Expertise Areas (comma-separated)"
                value={expertiseCsv}
                onChange={(e) => setExpertiseCsv(e.target.value)}
              />
              <ChitiInput
                label="Legal Full Name (Staged Review if changed)"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <ChitiInput
              label="Qualifications & Lineage (Staged Review if changed)"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
            />

            <ChitiTextarea
              label="Public Biography"
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              rows={3}
            />

            <ChitiButton type="submit" variant="primary" loading={saving}>
              Save Profile &amp; Services
            </ChitiButton>
          </form>
        </ChitiCard.Body>
      </ChitiCard>
    </div>
  );
}
