'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Flame, Plus, Upload } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiCheckbox,
  ChitiInput,
  ChitiModal,
  ChitiSelect,
  ChitiSkeleton,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function PartnerDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [partner, setPartner] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const [title, setTitle] = useState('');
  const [deity, setDeity] = useState('');
  const [category, setCategory] = useState('Sankalpa Puja');
  const [tithiRule, setTithiRule] = useState('Daily Morning');
  const [durationLabel, setDurationLabel] = useState('45 mins');
  const [priceInr, setPriceInr] = useState('1100');
  const [includedSamagri, setIncludedSamagri] = useState(true);
  const [prasadShippingIncluded, setPrasadShippingIncluded] = useState(true);
  const [description, setDescription] = useState('');

  const [proofOrder, setProofOrder] = useState<any>(null);
  const [priestNote, setPriestNote] = useState('');
  const [prasadTrackingCode, setPrasadTrackingCode] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const [sRes, oRes] = await Promise.all([
        fetch('/api/v2/partner/services', { cache: 'no-store' }),
        fetch('/api/v2/partner/orders', { cache: 'no-store' }),
      ]);
      if (sRes.status === 401 || sRes.status === 403) {
        const j = await sRes.json().catch(() => null);
        setAuthError(j?.error || 'Approved Partner access required.');
        return;
      }
      const sJson = await sRes.json();
      const oJson = await oRes.json();
      setPartner(sJson.partner);
      setServices(sJson.services ?? []);
      setOrders(oJson.orders ?? []);
      if (sJson.partner?.deity && !deity) setDeity(sJson.partner.deity);
    } finally {
      setLoading(false);
    }
  }, [deity]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/partner/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          deity,
          category,
          tithiRule,
          durationLabel,
          priceInr: Number(priceInr),
          includedSamagri,
          prasadShippingIncluded,
          description,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not publish Puja service.');
      } else {
        setTitle('');
        setDescription('');
        setSuccess('New Puja service added to your temple catalog.');
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleService = async (serviceId: string, nextActive: boolean) => {
    setBusy(true);
    try {
      await fetch('/api/v2/partner/services', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceId, isActive: nextActive }),
      });
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleUploadProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofOrder || !proofFile) {
      setError('Select a photo or PDF completion proof.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set('priestNote', priestNote);
      if (prasadTrackingCode.trim()) fd.set('prasadTrackingCode', prasadTrackingCode.trim());
      fd.set('file', proofFile);

      const res = await fetch(`/api/v2/partner/orders/${proofOrder.id}/proof`, {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Proof upload failed.');
      } else {
        setSuccess('Sacred completion proof uploaded & Sankalpa marked COMPLETED.');
        setProofOrder(null);
        setPriestNote('');
        setPrasadTrackingCode('');
        setProofFile(null);
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (authError) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="warning" title="Temple Partner Portal Restricted" description={authError} />
        <div className="flex gap-2">
          <ChitiLinkButton href="/partner/apply" variant="primary">
            Apply as Temple Partner
          </ChitiLinkButton>
          <ChitiLinkButton href="/login?next=/partner/dashboard" variant="outline">
            Sign In
          </ChitiLinkButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
            <Flame size={14} />
            <span>Temple Partner Workspace</span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            {partner?.templeName || 'Temple Dashboard'}
          </h1>
        </div>
        {partner && (
          <div className="flex items-center gap-2">
            <ChitiBadge variant={partner.verificationStatus === 'APPROVED' ? 'success' : 'warning'}>
              {partner.verificationStatus}
            </ChitiBadge>
            <ChitiLinkButton href={`/temples/${partner.id}`} variant="outline" size="sm">
              View Public Page
            </ChitiLinkButton>
          </div>
        )}
      </div>

      {error && <ChitiAlert variant="error" title="Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Incoming Devotee Sankalpa Queue"
          description="Verify Sankalpa Gotra/Nakshatra details and upload sacred completion proof after ritual."
        />
        <ChitiCard.Body>
          {orders.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              No Sankalpa orders received yet.
            </p>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ background: 'var(--color-surface-2)' }}
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm">
                      {ord.service?.title || 'Sankalpa Puja'} · {ord.devoteeName}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      Date: {ord.preferredDate} · Gotra: {ord.gotra || '—'} · Nakshatra:{' '}
                      {ord.birthNakshatra || '—'} · Rashi: {ord.birthRashi || '—'}
                    </div>
                    <div className="text-xs italic" style={{ color: 'var(--color-text-secondary)' }}>
                      Intention: &ldquo;{ord.sankalpaIntention}&rdquo;
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <ChitiBadge variant={ord.status === 'COMPLETED' ? 'success' : ord.paymentStatus === 'PAID' ? 'info' : 'warning'}>
                      {ord.status} (₹{ord.partnerNetInr} net)
                    </ChitiBadge>
                    {ord.paymentStatus === 'PAID' && ord.status !== 'COMPLETED' && (
                      <ChitiButton size="sm" variant="primary" onClick={() => setProofOrder(ord)}>
                        <Upload size={13} />
                        Upload Proof &amp; Complete
                      </ChitiButton>
                    )}
                    {ord.proof && (
                      <a
                        href={`/api/v2/puja/orders/${ord.id}/proof`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold underline"
                        style={{ color: 'var(--color-brand-primary)' }}
                      >
                        View Uploaded Proof
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChitiCard.Body>
      </ChitiCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header title="Add Puja Service to Catalog" />
            <form onSubmit={handleAddService}>
              <ChitiCard.Body>
                <div className="space-y-3">
                  <ChitiInput label="Ritual / Puja Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rudrabhishek Sankalpa" required />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ChitiInput label="Deity" value={deity} onChange={(e) => setDeity(e.target.value)} required />
                    <ChitiSelect
                      label="Category"
                      value={category}
                      onChange={setCategory}
                      options={[
                        { value: 'Sankalpa Puja', label: 'Sankalpa Puja' },
                        { value: 'Abhishek', label: 'Abhishek' },
                        { value: 'Havan', label: 'Havan / Homam' },
                        { value: 'Dosha Shanti', label: 'Dosha Shanti' },
                      ]}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <ChitiInput label="Tithi / Schedule" value={tithiRule} onChange={(e) => setTithiRule(e.target.value)} />
                    <ChitiInput label="Duration" value={durationLabel} onChange={(e) => setDurationLabel(e.target.value)} />
                    <ChitiInput label="Fee (INR)" type="number" min={101} value={priceInr} onChange={(e) => setPriceInr(e.target.value)} required />
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <ChitiCheckbox label="Samagri Included" checked={includedSamagri} onChange={(e) => setIncludedSamagri(e.target.checked)} />
                    <ChitiCheckbox label="Prasad Dispatch" checked={prasadShippingIncluded} onChange={(e) => setPrasadShippingIncluded(e.target.checked)} />
                  </div>
                  <ChitiTextarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
              </ChitiCard.Body>
              <ChitiCard.Footer>
                <ChitiButton type="submit" variant="primary" disabled={busy}>
                  <Plus size={14} />
                  Publish Puja Service
                </ChitiButton>
              </ChitiCard.Footer>
            </form>
          </ChitiCard>
        </div>

        <div className="lg:col-span-6">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header title={`Active Ritual Catalog (${services.length})`} />
            <ChitiCard.Body>
              {services.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  Add your first ritual on the left to start receiving Sankalpa bookings.
                </p>
              ) : (
                <div className="space-y-3">
                  {services.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl flex items-center justify-between gap-3"
                      style={{ background: 'var(--color-surface-2)' }}
                    >
                      <div>
                        <div className="font-semibold text-sm">{s.title}</div>
                        <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                          ₹{s.priceInr} · {s.tithiRule} · {s.durationLabel}
                        </div>
                      </div>
                      <ChitiButton
                        size="sm"
                        variant={s.isActive ? 'outline' : 'secondary'}
                        onClick={() => void handleToggleService(s.id, !s.isActive)}
                      >
                        {s.isActive ? 'Active (Pause)' : 'Paused (Enable)'}
                      </ChitiButton>
                    </div>
                  ))}
                </div>
              )}
            </ChitiCard.Body>
          </ChitiCard>
        </div>
      </div>

      <ChitiModal open={Boolean(proofOrder)} onClose={() => setProofOrder(null)} size="md">
        <ChitiModal.Header
          title="Upload Sacred Ritual Proof"
          description={`Fulfill Sankalpa order for ${proofOrder?.devoteeName || ''}`}
          onClose={() => setProofOrder(null)}
        />
        <form onSubmit={handleUploadProof}>
          <ChitiModal.Body>
            <div className="space-y-4">
              <ChitiTextarea
                label="Priest Completion Note"
                value={priestNote}
                onChange={(e) => setPriestNote(e.target.value)}
                placeholder="Completed morning Rudrabhishek with Sankalpa name & Gotra chanted at sanctum."
                required
              />
              <ChitiInput
                label="Prasad Tracking Code (Optional)"
                value={prasadTrackingCode}
                onChange={(e) => setPrasadTrackingCode(e.target.value)}
                placeholder="e.g. INDPOST987654"
              />
              <div>
                <label className="block text-xs font-semibold mb-1">Completion Photo / Document (PNG, JPG, PDF)</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                  required
                  className="text-xs w-full"
                />
              </div>
            </div>
          </ChitiModal.Body>
          <ChitiModal.Footer>
            <ChitiButton type="submit" variant="primary" disabled={busy}>
              {busy ? 'Uploading Proof...' : 'Submit Proof & Mark Completed'}
            </ChitiButton>
          </ChitiModal.Footer>
        </form>
      </ChitiModal>
    </div>
  );
}
