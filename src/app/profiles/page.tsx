'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiCheckbox,
  ChitiInput,
  ChitiModal,
  ChitiRadioGroup,
  ChitiSkeleton,
  ChitiStatCard,
} from '@chiti/ui';

interface ProfileItem {
  id: string;
  displayName: string;
  birthDate: string | null;
  birthTime: string | null;
  birthPlace: string | null;
  isMinor: boolean;
  relationType: string;
}

const RELATION_OPTIONS = [
  { value: 'SELF', label: 'Self', description: 'Your own personal birth chart' },
  {
    value: 'GUARDIAN_MANAGED',
    label: 'Child / Minor (Guardian)',
    description: 'Managed under guardian consent',
  },
  {
    value: 'WITH_CONSENT',
    label: 'Family Member (With Consent)',
    description: 'Spouse, parent, or relative with permission',
  },
];

export default function ProfilesPage() {
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Create form state
  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [relationType, setRelationType] = useState('SELF');
  const [consentGranted, setConsentGranted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Edit modal state
  const [editing, setEditing] = useState<ProfileItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editPlace, setEditPlace] = useState('');

  // Delete confirm modal state
  const [deleting, setDeleting] = useState<ProfileItem | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v2/profiles', { cache: 'no-store' });
      if (res.status === 401) {
        setUnauthenticated(true);
        setProfiles([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load birth profiles.');
        return;
      }
      setUnauthenticated(false);
      setProfiles(data.profiles ?? []);
    } catch {
      setError('Unable to reach profiles service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (displayName.trim().length < 2) {
      setError('Profile name must be at least 2 characters.');
      return;
    }
    if (!consentGranted) {
      setError('Please confirm consent to store birth details for Jyotish calculations.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v2/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          birthDate: birthDate || null,
          birthTime: birthTime || null,
          birthPlace: birthPlace.trim() || null,
          relationType,
          isMinor: relationType === 'GUARDIAN_MANAGED',
          consentGranted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save birth profile.');
        return;
      }
      setDisplayName('');
      setBirthDate('');
      setBirthTime('');
      setBirthPlace('');
      setConsentGranted(false);
      setSuccess(`Saved birth profile for ${data.profile.displayName}.`);
      await loadProfiles();
    } catch {
      setError('Network error while creating profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    const res = await fetch(`/api/v2/profiles/${editing.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: editName.trim(),
        birthPlace: editPlace.trim() || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to update profile.');
      return;
    }
    setEditing(null);
    setSuccess('Profile updated.');
    await loadProfiles();
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setError(null);
    const res = await fetch(`/api/v2/profiles/${deleting.id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error || 'Could not delete profile.');
      return;
    }
    setDeleting(null);
    setSuccess('Profile deleted cleanly.');
    await loadProfiles();
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <ChitiSkeleton variant="rectangular" height={48} />
        <ChitiSkeleton variant="rectangular" height={180} />
      </div>
    );
  }

  if (unauthenticated) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert
          variant="warning"
          title="Sign in required"
          description="Your family birth profiles are private and protected by PJOS Ownership Guard."
        />
        <Link href="/login">
          <ChitiButton variant="primary" size="md">
            Sign in with Mobile OTP
          </ChitiButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Birth &amp; Family Profiles
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Manage protected birth profiles owned by your verified account.
          </p>
        </div>

        <a href="/api/v2/profiles/export" download>
          <ChitiButton variant="secondary" size="sm">
            Export My Data (JSON)
          </ChitiButton>
        </a>
      </div>

      {error && <ChitiAlert variant="error" title="Action Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Saved" description={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChitiStatCard label="Saved Profiles" value={String(profiles.length)} helperText="PJOS-isolated records" />
        <ChitiStatCard
          label="Guardian Managed"
          value={String(profiles.filter((p) => p.isMinor).length)}
          helperText="Protected minor charts"
        />
        <ChitiStatCard label="Data Privacy" value="Consent Active" delta="DPDP" trend="up" helperText="Exportable anytime" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <ChitiCard variant="elevated" padding="lg">
            <ChitiCard.Header title="Add Birth Profile" description="Create a profile under your account." />
            <ChitiCard.Body>
              <form onSubmit={handleCreate} className="space-y-4">
                <ChitiInput
                  label="Full Name"
                  placeholder="Prabhakar Sharma"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ChitiInput
                    label="Birth Date"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                  <ChitiInput
                    label="Birth Time"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                  />
                </div>
                <ChitiInput
                  label="Birth Place"
                  placeholder="Varanasi, Uttar Pradesh"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                />
                <ChitiRadioGroup
                  label="Relationship"
                  options={RELATION_OPTIONS}
                  value={relationType}
                  onChange={setRelationType}
                />
                <ChitiCheckbox
                  label="I consent to storing these birth details"
                  description="Used strictly for Kundli and consultation calculations."
                  checked={consentGranted}
                  onChange={(e) => setConsentGranted(e.target.checked)}
                />
                <ChitiButton type="submit" variant="primary" size="md" loading={submitting} className="w-full">
                  Save Birth Profile
                </ChitiButton>
              </form>
            </ChitiCard.Body>
          </ChitiCard>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {profiles.length === 0 ? (
            <ChitiCard variant="outlined" padding="lg">
              <ChitiCard.Header
                title="No birth profiles yet"
                description="Add your own birth details or a family member's birth details to get started."
              />
            </ChitiCard>
          ) : (
            profiles.map((p) => (
              <ChitiCard key={p.id} variant="outlined" padding="md">
                <ChitiCard.Body>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                          {p.displayName}
                        </h2>
                        <ChitiBadge variant="info">{p.relationType}</ChitiBadge>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        DOB: {p.birthDate || 'Not set'} · Time: {p.birthTime || 'Not set'} · Place: {p.birthPlace || 'Not set'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link href={`/kundli?personId=${encodeURIComponent(p.id)}`}>
                        <ChitiButton variant="primary" size="sm">
                          Open Kundli
                        </ChitiButton>
                      </Link>
                      <ChitiButton
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditing(p);
                          setEditName(p.displayName);
                          setEditPlace(p.birthPlace || '');
                        }}
                      >
                        Edit
                      </ChitiButton>
                      <ChitiButton
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleting(p)}
                      >
                        Delete
                      </ChitiButton>
                    </div>
                  </div>
                </ChitiCard.Body>
              </ChitiCard>
            ))
          )}
        </div>
      </div>

      <ChitiModal open={Boolean(editing)} onClose={() => setEditing(null)} size="md">
        <ChitiModal.Header
          title="Edit Birth Profile"
          description="Update profile name or birth location."
          onClose={() => setEditing(null)}
        />
        <form onSubmit={handleSaveEdit}>
          <ChitiModal.Body>
            <div className="space-y-4">
              <ChitiInput
                label="Full Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
              <ChitiInput
                label="Birth Place"
                value={editPlace}
                onChange={(e) => setEditPlace(e.target.value)}
              />
            </div>
          </ChitiModal.Body>
          <ChitiModal.Footer>
            <ChitiButton type="button" variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </ChitiButton>
            <ChitiButton type="submit" variant="primary">
              Save Changes
            </ChitiButton>
          </ChitiModal.Footer>
        </form>
      </ChitiModal>

      <ChitiModal open={Boolean(deleting)} onClose={() => setDeleting(null)} size="sm">
        <ChitiModal.Header
          title="Delete Profile"
          description={`Remove ${deleting?.displayName ?? 'this profile'} from your account?`}
          onClose={() => setDeleting(null)}
        />
        <ChitiModal.Footer>
          <ChitiButton type="button" variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </ChitiButton>
          <ChitiButton type="button" variant="destructive" onClick={handleConfirmDelete}>
            Confirm Delete
          </ChitiButton>
        </ChitiModal.Footer>
      </ChitiModal>
    </div>
  );
}
