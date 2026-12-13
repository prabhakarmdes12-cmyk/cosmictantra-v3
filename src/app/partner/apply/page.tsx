'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
  ChitiSkeleton,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

const IMAGE_CHOICES = [
  { value: '/images/darshan/kashi-vishwanath.jpg', label: 'Kashi Vishwanath Courtyard' },
  { value: '/images/darshan/ganga-aarti.jpg', label: 'Ganga Aarti Ghat' },
  { value: '/images/darshan/mahakaleshwar.jpg', label: 'Mahakaleshwar Shrine' },
  { value: '/images/darshan/kedarnath.jpg', label: 'Kedarnath Sanctum' },
  { value: '/images/darshan/somnath.jpg', label: 'Somnath Heritage Shrine' },
  { value: '/images/darshan/ram-mandir.jpg', label: 'Ram Mandir Sanctuary' },
  { value: '/images/darshan/kamakhya.jpg', label: 'Kamakhya Temple' },
  { value: '/images/darshan/baidyanath.jpg', label: 'Baidyanath Dham' },
];

export default function PartnerApplyPage() {
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [partner, setPartner] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);

  const [templeName, setTempleName] = useState('');
  const [deity, setDeity] = useState('Lord Shiva');
  const [tradition, setTradition] = useState('Smartta / Shaiva');
  const [city, setCity] = useState('Varanasi');
  const [state, setState] = useState('Uttar Pradesh');
  const [trustRegNumber, setTrustRegNumber] = useState('');
  const [priestName, setPriestName] = useState('');
  const [email, setEmail] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/darshan/kashi-vishwanath.jpg');
  const [description, setDescription] = useState('');

  const [docType, setDocType] = useState('TRUST_REGISTRATION');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadPartner = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v2/partner/application', { cache: 'no-store' });
      if (res.status === 401) {
        setUnauthenticated(true);
        return;
      }
      const json = await res.json();
      setUnauthenticated(false);
      setPartner(json.partner);
      setDocuments(json.documents ?? []);
      if (json.partner) {
        setTempleName(json.partner.templeName || '');
        setDeity(json.partner.deity || 'Lord Shiva');
        setTradition(json.partner.tradition || '');
        setCity(json.partner.city || '');
        setState(json.partner.state || '');
        setTrustRegNumber(json.partner.trustRegNumber || '');
        setPriestName(json.partner.priestName || '');
        setEmail(json.partner.email || '');
        setImageUrl(json.partner.imageUrl || '/images/darshan/kashi-vishwanath.jpg');
        setDescription(json.partner.description || '');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPartner();
  }, [loadPartner]);

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/partner/application', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templeName,
          deity,
          tradition,
          city,
          state,
          trustRegNumber,
          priestName,
          email,
          imageUrl,
          description,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not save temple draft.');
      } else {
        setSuccess('Temple partner draft saved.');
        await loadPartner();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDoc = async () => {
    if (!docFile) {
      setError('Select a PDF or image document to upload.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set('docType', docType);
      fd.set('file', docFile);
      const res = await fetch('/api/v2/partner/application/documents', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Upload failed.');
      } else {
        setDocFile(null);
        setSuccess('Document uploaded privately for Admin verification.');
        await loadPartner();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v2/partner/application/documents/${docId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not delete document.');
      } else {
        await loadPartner();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/partner/application/submit', { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not submit application.');
      } else {
        setSuccess('Temple verification application submitted for Admin review.');
        await loadPartner();
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (unauthenticated) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert
          variant="info"
          title="Sign in to Onboard Your Temple"
          description="Verify your mobile OTP to register your temple trust, priest credentials, and Puja catalog."
        />
        <ChitiLinkButton href="/login?next=/partner/apply" variant="primary">
          Sign in with Mobile OTP
        </ChitiLinkButton>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Temple &amp; Spiritual Partner Onboarding
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Register your temple trust for Admin verification (First 10 Partner Launch Cohort).
          </p>
        </div>
        {partner && <ChitiBadge variant={partner.verificationStatus === 'APPROVED' ? 'success' : 'warning'}>{partner.verificationStatus}</ChitiBadge>}
      </div>

      {partner?.verificationStatus === 'APPROVED' && (
        <ChitiAlert
          variant="success"
          title="Temple Approved & Active"
          description="Your temple is live in public discovery. Manage Puja services and upload ritual completion proofs in Partner Dashboard."
        />
      )}

      {partner?.rejectionReason && (
        <ChitiAlert variant="warning" title="Admin Review Note" description={partner.rejectionReason} />
      )}

      {error && <ChitiAlert variant="error" title="Action Failed" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Saved" description={success} onDismiss={() => setSuccess(null)} />}

      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header title="1. Temple & Priest Identity Details" />
        <form onSubmit={handleSaveDraft}>
          <ChitiCard.Body>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ChitiInput label="Temple / Trust Name" value={templeName} onChange={(e) => setTempleName(e.target.value)} required />
                <ChitiInput label="Presiding Deity" value={deity} onChange={(e) => setDeity(e.target.value)} required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ChitiInput label="Head Priest Name" value={priestName} onChange={(e) => setPriestName(e.target.value)} required />
                <ChitiInput label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
                <ChitiInput label="State" value={state} onChange={(e) => setState(e.target.value)} required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ChitiInput label="Lineage / Tradition" value={tradition} onChange={(e) => setTradition(e.target.value)} />
                <ChitiInput label="Trust Reg No." value={trustRegNumber} onChange={(e) => setTrustRegNumber(e.target.value)} />
                <ChitiSelect label="Shrine Cover Visual" value={imageUrl} onChange={setImageUrl} options={IMAGE_CHOICES} />
              </div>
              <ChitiTextarea
                label="Temple History & Ritual Overview"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe sacred lineage, daily Abhishek/Arti timings, and Sankalpa practices..."
              />
            </div>
          </ChitiCard.Body>
          <ChitiCard.Footer>
            <div className="flex flex-wrap gap-3">
              <ChitiButton type="submit" variant="secondary" disabled={busy}>
                Save Draft
              </ChitiButton>
              {partner?.verificationStatus === 'APPROVED' && (
                <ChitiLinkButton href="/partner/dashboard" variant="primary">
                  Open Partner Dashboard →
                </ChitiLinkButton>
              )}
            </div>
          </ChitiCard.Footer>
        </form>
      </ChitiCard>

      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="2. Private Trust & Authorization Documents"
          description="Uploaded files stay encrypted in private storage and are accessible only to you and Admin reviewers."
        />
        <ChitiCard.Body>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <ChitiSelect
                label="Document Type"
                value={docType}
                onChange={setDocType}
                options={[
                  { value: 'TRUST_REGISTRATION', label: 'Temple Trust Registration' },
                  { value: 'TEMPLE_AUTHORIZATION', label: 'Temple Authorization Letter' },
                  { value: 'PRIEST_ID', label: 'Head Priest ID' },
                  { value: 'PAN', label: 'Trust / Priest PAN' },
                  { value: 'BANK_PROOF', label: 'Cancelled Cheque / Bank Proof' },
                ]}
              />
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                  File (PDF / PNG / JPG)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                  className="text-xs w-full"
                />
              </div>
              <ChitiButton variant="outline" onClick={() => void handleUploadDoc()} disabled={busy}>
                <Upload size={14} />
                Upload Document
              </ChitiButton>
            </div>

            {documents.length > 0 && (
              <div className="space-y-2">
                {documents.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-lg flex items-center justify-between text-xs"
                    style={{ background: 'var(--color-surface-2)' }}
                  >
                    <div>
                      <strong>{d.docType}</strong> · {d.originalFileName} ({d.reviewStatus})
                    </div>
                    {partner?.verificationStatus !== 'APPROVED' && (
                      <ChitiButton size="sm" variant="ghost" onClick={() => void handleDeleteDoc(d.id)}>
                        <Trash2 size={14} />
                      </ChitiButton>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </ChitiCard.Body>
        <ChitiCard.Footer>
          <ChitiButton
            variant="primary"
            disabled={busy || partner?.verificationStatus === 'APPROVED' || partner?.verificationStatus === 'SUBMITTED'}
            onClick={() => void handleSubmit()}
          >
            Submit Temple Application for Admin Review
          </ChitiButton>
        </ChitiCard.Footer>
      </ChitiCard>
    </div>
  );
}
