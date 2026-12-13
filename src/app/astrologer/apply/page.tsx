'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiCheckbox,
  ChitiFileUpload,
  ChitiInput,
  ChitiSelect,
  ChitiSkeleton,
  ChitiStepper,
  ChitiTextarea,
} from '@chiti/ui';

const LANGUAGE_CHOICES = ['Hindi', 'English', 'Sanskrit', 'Marathi', 'Tamil', 'Telugu', 'Bengali', 'Gujarati'];
const EXPERTISE_CHOICES = ['Kundali', 'Marriage / Milan', 'Career & Finance', 'Prashna', 'Vastu', 'Muhurat', 'Remedies / Upaya', 'Panchang'];
const DOC_TYPE_OPTIONS = [
  { value: 'PAN', label: 'PAN Card (Government ID)' },
  { value: 'AADHAAR_MASKED', label: 'Masked Aadhaar (Government ID)' },
  { value: 'CERTIFICATE', label: 'Jyotish Degree / Certificate' },
  { value: 'LINEAGE_LETTER', label: 'Gurukul / Parampara Letter' },
];
const DURATION_OPTIONS = [
  { value: '15', label: '15 Minutes' },
  { value: '30', label: '30 Minutes' },
  { value: '45', label: '45 Minutes' },
  { value: '60', label: '60 Minutes' },
];

export default function AstrologerApplyPage() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [status, setStatus] = useState<string>('DRAFT');
  const [rejectedReason, setRejectedReason] = useState<string | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Varanasi');
  const [state, setState] = useState('Uttar Pradesh');
  const [biography, setBiography] = useState('');
  const [tradition, setTradition] = useState('Parashari / Kashi Parampara');
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [languages, setLanguages] = useState<string[]>(['Hindi', 'English']);
  const [expertise, setExpertise] = useState<string[]>(['Kundali']);
  const [pricePerSession, setPricePerSession] = useState('501');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [docType, setDocType] = useState('PAN');
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [declaredTruthful, setDeclaredTruthful] = useState(false);

  const isLocked = status === 'SUBMITTED' || status === 'UNDER_REVIEW' || status === 'APPROVED' || status === 'SUSPENDED';

  const loadApplication = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v2/astrologers/application', { cache: 'no-store' });
      if (res.status === 401) {
        setUnauthenticated(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not load onboarding application.');
        return;
      }
      setUnauthenticated(false);
      if (json.application) {
        const a = json.application;
        setStatus(a.verificationStatus || 'DRAFT');
        setRejectedReason(a.rejectedReason ?? null);
        setFullName(a.fullName || '');
        setDisplayName(a.displayName || '');
        setEmail(a.email || '');
        setCity(a.city || 'Varanasi');
        setState(a.state || 'Uttar Pradesh');
        setBiography(a.biography || '');
        setTradition(a.tradition || 'Parashari / Kashi Parampara');
        setQualifications(a.qualifications || '');
        setYearsExperience(String(a.yearsExperience ?? 0));
        setLanguages(Array.isArray(a.languages) ? a.languages : ['Hindi']);
        setExpertise(Array.isArray(a.expertise) ? a.expertise : ['Kundali']);
        setPricePerSession(String(a.pricePerSession ?? 501));
        setDurationMinutes(String(a.durationMinutes ?? 30));
      }
      setDocuments(json.documents ?? []);
      setLogs(json.logs ?? []);
    } catch {
      setError('Unable to reach onboarding service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const saveDraft = async (): Promise<boolean> => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/astrologers/application', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          displayName: displayName || fullName,
          email: email || null,
          city,
          state,
          biography,
          tradition,
          qualifications,
          yearsExperience: Number(yearsExperience) || 0,
          languages,
          expertise,
          pricePerSession: Number(pricePerSession) || 501,
          durationMinutes: Number(durationMinutes) || 30,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Failed to save draft.');
        return false;
      }
      setStatus(json.application.verificationStatus);
      setSuccess('Application draft saved.');
      return true;
    } catch {
      setError('Network error while saving draft.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async () => {
    const file = stagedFiles[0];
    if (!file) {
      setError('Choose a PDF, PNG, or JPEG file first.');
      return;
    }
    setUploading(true);
    setError(null);
    setSuccess(null);
    try {
      const form = new FormData();
      form.append('docType', docType);
      form.append('file', file);
      const res = await fetch('/api/v2/astrologers/application/documents', {
        method: 'POST',
        body: form,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Failed to upload verification document.');
        return;
      }
      setStagedFiles([]);
      setSuccess(`Uploaded ${json.document.originalFileName} privately.`);
      await loadApplication();
    } catch {
      setError('Network error during document upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    setError(null);
    const res = await fetch(`/api/v2/astrologers/application/documents/${docId}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const j = await res.json().catch(() => null);
      setError(j?.error || 'Could not remove document.');
      return;
    }
    await loadApplication();
  };

  const handleSubmitApplication = async () => {
    if (!declaredTruthful) {
      setError('Please confirm that your credentials and KYC documents are authentic.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const saved = await saveDraft();
      if (!saved) {
        setSubmitting(false);
        return;
      }
      const res = await fetch('/api/v2/astrologers/application/submit', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Unable to submit application.');
        return;
      }
      setStatus(json.application.verificationStatus);
      setSuccess('Application submitted cleanly for Admin verification!');
      await loadApplication();
    } catch {
      setError('Network error while submitting application.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <ChitiSkeleton variant="rectangular" height={56} />
        <ChitiSkeleton variant="rectangular" height={300} />
      </div>
    );
  }

  if (unauthenticated) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert
          variant="warning"
          title="Sign in to apply as a Vedic Astrologer"
          description="Verify your mobile number via OTP first so your onboarding application and private KYC documents are protected under your account."
        />
        <Link href="/login">
          <ChitiButton variant="primary" size="md">
            Sign in with Mobile OTP
          </ChitiButton>
        </Link>
      </div>
    );
  }

  const badgeVariant =
    status === 'APPROVED'
      ? 'success'
      : status === 'REJECTED' || status === 'SUSPENDED'
        ? 'error'
        : status === 'NEEDS_INFO'
          ? 'warning'
          : 'info';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Astrologer Onboarding &amp; KYC Verification
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            WF09 Practitioner Verification · Unapproved profiles are never listed publicly or enabled for paid bookings.
          </p>
        </div>

        <ChitiBadge variant={badgeVariant}>Status: {status}</ChitiBadge>
      </div>

      {rejectedReason && (
        <ChitiAlert
          variant="warning"
          title="Reviewer Feedback"
          description={rejectedReason}
        />
      )}
      {status === 'APPROVED' && (
        <ChitiAlert
          variant="success"
          title="Verified Practitioner Active"
          description="Your profile has been approved and listed in the verified Astrologer directory."
        />
      )}
      {error && (
        <ChitiAlert variant="error" title="Onboarding Error" description={error} onDismiss={() => setError(null)} />
      )}
      {success && (
        <ChitiAlert variant="success" title="Saved" description={success} onDismiss={() => setSuccess(null)} />
      )}

      <ChitiStepper
        currentStep={step}
        onStepClick={setStep}
        steps={[
          { title: 'Identity & Bio' },
          { title: 'Lineage & Rates' },
          { title: 'Private KYC Docs' },
          { title: 'Submit Review' },
        ]}
      />

      <ChitiCard variant="elevated" padding="lg">
        <ChitiCard.Body>
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ChitiInput
                  label="Legal Full Name (matches KYC)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={isLocked}
                  required
                />
                <ChitiInput
                  label="Public Display Name"
                  placeholder="Acharya Raghav Shastri"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isLocked}
                />
                <ChitiInput
                  label="Contact Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLocked}
                />
                <ChitiInput
                  label="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={isLocked}
                  required
                />
                <ChitiInput
                  label="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  disabled={isLocked}
                />
              </div>
              <ChitiTextarea
                label="Biography & Practice Summary"
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                disabled={isLocked}
                maxLength={1000}
                showCount
                placeholder="Describe your Jyotish training, sampradaya, and consultation focus..."
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ChitiInput
                  label="Tradition / Sampradaya"
                  value={tradition}
                  onChange={(e) => setTradition(e.target.value)}
                  disabled={isLocked}
                />
                <ChitiInput
                  label="Qualifications / Acharya Title"
                  placeholder="Jyotish Acharya, Sampurnanand Sanskrit Vishwavidyalaya"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  disabled={isLocked}
                  required
                />
                <ChitiInput
                  label="Years of Experience"
                  type="number"
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  disabled={isLocked}
                />
                <ChitiInput
                  label="Consultation Fee (INR)"
                  type="number"
                  value={pricePerSession}
                  onChange={(e) => setPricePerSession(e.target.value)}
                  disabled={isLocked}
                />
                <ChitiSelect
                  label="Standard Session Duration"
                  value={durationMinutes}
                  onChange={setDurationMinutes}
                  options={DURATION_OPTIONS}
                  disabled={isLocked}
                />
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold">Consultation Languages</div>
                <div className="flex flex-wrap gap-4">
                  {LANGUAGE_CHOICES.map((lang) => (
                    <ChitiCheckbox
                      key={lang}
                      label={lang}
                      checked={languages.includes(lang)}
                      disabled={isLocked}
                      onChange={() => toggleItem(languages, setLanguages, lang)}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold">Areas of Expertise</div>
                <div className="flex flex-wrap gap-4">
                  {EXPERTISE_CHOICES.map((exp) => (
                    <ChitiCheckbox
                      key={exp}
                      label={exp}
                      checked={expertise.includes(exp)}
                      disabled={isLocked}
                      onChange={() => toggleItem(expertise, setExpertise, exp)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <ChitiAlert
                variant="info"
                title="Private Verification Storage (BR01)"
                description="Identity proofs and certificates are stored outside public directories and accessible only to you and verified Compliance Admins."
              />

              {!isLocked && (
                <div className="space-y-4">
                  <div className="max-w-xs">
                    <ChitiSelect
                      label="Document Type"
                      value={docType}
                      onChange={setDocType}
                      options={DOC_TYPE_OPTIONS}
                    />
                  </div>
                  <ChitiFileUpload
                    label="Upload Verification File"
                    hint="PDF, PNG, JPEG, or WebP up to 5 MB"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    maxSizeBytes={5 * 1024 * 1024}
                    files={stagedFiles}
                    onFilesChange={setStagedFiles}
                  />
                  <ChitiButton
                    type="button"
                    variant="primary"
                    size="sm"
                    loading={uploading}
                    onClick={handleUploadDoc}
                  >
                    Upload Private Document
                  </ChitiButton>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-sm font-semibold">Uploaded Verification Documents ({documents.length})</div>
                {documents.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    No documents uploaded yet. Upload at least one PAN or Masked Aadhaar to submit.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {documents.map((d) => (
                      <li
                        key={d.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg"
                        style={{
                          background: 'var(--color-surface-2)',
                          border: '1px solid var(--color-border-subtle)',
                        }}
                      >
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold">
                            {d.docType} — {d.originalFileName}
                          </div>
                          <div className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                            {(d.sizeBytes / 1024).toFixed(1)} KB · sha256:{String(d.sha256).slice(0, 12)}…
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <a href={d.downloadUrl} target="_blank" rel="noreferrer">
                            <ChitiButton variant="secondary" size="sm">View</ChitiButton>
                          </a>
                          {!isLocked && (
                            <ChitiButton
                              variant="destructive"
                              size="sm"
                              onClick={() => void handleDeleteDoc(d.id)}
                            >
                              Remove
                            </ChitiButton>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="text-sm space-y-2">
                <div><strong>Name:</strong> {fullName || '—'} ({displayName || '—'})</div>
                <div><strong>Location:</strong> {city}, {state}</div>
                <div><strong>Qualifications:</strong> {qualifications || '—'}</div>
                <div><strong>Languages:</strong> {languages.join(', ')}</div>
                <div><strong>Uploaded Documents:</strong> {documents.length}</div>
              </div>

              {!isLocked && (
                <ChitiCheckbox
                  label="I certify that all uploaded KYC documents and Jyotish qualifications are genuine."
                  checked={declaredTruthful}
                  onChange={(e) => setDeclaredTruthful(e.target.checked)}
                />
              )}

              {logs.length > 0 && (
                <div className="pt-3 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                    Verification Audit Log
                  </div>
                  <ul className="space-y-1 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    {logs.map((l) => (
                      <li key={l.id}>
                        {l.fromStatus} → <strong>{l.toStatus}</strong> {l.reason ? `(${l.reason})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </ChitiCard.Body>

        <ChitiCard.Footer>
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <ChitiButton
                variant="secondary"
                size="sm"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                Back
              </ChitiButton>
              {!isLocked && (
                <ChitiButton variant="outline" size="sm" loading={saving} onClick={saveDraft}>
                  Save Draft
                </ChitiButton>
              )}
            </div>

            <div className="flex gap-2">
              {step < 3 ? (
                <ChitiButton
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    if (!isLocked) await saveDraft();
                    setStep((s) => Math.min(3, s + 1));
                  }}
                >
                  Next Step
                </ChitiButton>
              ) : !isLocked ? (
                <ChitiButton
                  variant="primary"
                  size="sm"
                  loading={submitting}
                  onClick={handleSubmitApplication}
                >
                  Submit for Verification
                </ChitiButton>
              ) : null}
            </div>
          </div>
        </ChitiCard.Footer>
      </ChitiCard>
    </div>
  );
}
