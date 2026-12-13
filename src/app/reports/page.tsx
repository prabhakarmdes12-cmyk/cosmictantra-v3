'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiModal,
  ChitiSelect,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import {
  fetchAuthenticatedProfiles,
  readStoredBirthProfile,
} from '@/lib/jyotish/birthMemory';

export default function PaidReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [authenticated, setAuthenticated] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState('master-janma-kundli');
  const [locale, setLocale] = useState('en');
  const [personId, setPersonId] = useState('');
  const [partnerPersonId, setPartnerPersonId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [birthDate, setBirthDate] = useState('1994-08-18');
  const [birthTime, setBirthTime] = useState('07:45');
  const [birthPlace, setBirthPlace] = useState('Varanasi, Uttar Pradesh');
  const [partnerBirthDate, setPartnerBirthDate] = useState('1996-02-11');
  const [partnerBirthTime, setPartnerBirthTime] = useState('14:20');
  const [partnerBirthPlace, setPartnerBirthPlace] = useState('Patna, Bihar');

  const [checkoutData, setCheckoutData] = useState<{ order: any; razorpay: any } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [repRes, profAuth] = await Promise.all([
        fetch('/api/v2/reports', { cache: 'no-store' }),
        fetchAuthenticatedProfiles(),
      ]);
      const repJson = await repRes.json();
      setCatalog(repJson.catalog ?? []);
      setOrders(repJson.orders ?? []);
      setAuthenticated(Boolean(repJson.authenticated || profAuth.authenticated));
      setProfiles(profAuth.profiles ?? []);
      if (profAuth.profiles?.length && !personId) {
        const first = profAuth.profiles[0];
        setSubjectName(first.displayName || '');
        if (first.birthDate) setBirthDate(first.birthDate);
        if (first.birthTime) setBirthTime(first.birthTime);
        if (first.birthPlace) setBirthPlace(first.birthPlace);
      } else {
        const stored = readStoredBirthProfile();
        if (stored) {
          setSubjectName(stored.name);
          setBirthDate(stored.birthDate);
          setBirthTime(stored.birthTime);
          setBirthPlace(stored.locationName);
        }
      }
    } catch {
      setError('Could not load Paid Reports catalog.');
    } finally {
      setLoading(false);
    }
  }, [personId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeProduct = catalog.find((p) => p.slug === selectedSlug) ?? catalog[0] ?? null;

  const handleOrderReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticated) {
      router.push('/login?next=/reports');
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/v2/reports/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlugOrId: selectedSlug,
          locale,
          personId: personId || null,
          partnerPersonId: partnerPersonId || null,
          subjectName,
          birthDate,
          birthTime,
          birthPlace,
          partnerBirthDate,
          partnerBirthTime,
          partnerBirthPlace,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not create report order.');
        return;
      }

      const coRes = await fetch(`/api/v2/reports/orders/${json.order.id}/checkout`, { method: 'POST' });
      const coJson = await coRes.json();
      if (!coRes.ok || !coJson.ok) {
        setError(coJson.error || 'Checkout creation failed.');
        return;
      }
      setCheckoutData({ order: json.order, razorpay: coJson.order });
      await loadData();
    } catch {
      setError('Network error creating report order.');
    } finally {
      setBusy(false);
    }
  };

  const handleRetry = async (orderId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v2/reports/orders/${orderId}/retry`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Retry failed.');
      } else {
        setSuccess('Report PDF regeneration triggered.');
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={280} />;

  return (
    <div className="space-y-6">
      <section
        className="rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{
          background: 'linear-gradient(135deg, var(--ct-ivory-soft) 0%, var(--ct-sandstone) 100%)',
          border: '1px solid rgba(142, 111, 29, 0.35)',
          color: 'var(--color-text-primary)',
        }}
      >
        <div className="space-y-2 max-w-2xl">
          <ChitiBadge variant="warning">Deterministic Scholar PDFs · Multi-Locale</ChitiBadge>
          <h1
            className="text-2xl sm:text-4xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Certified Jyotish Dossiers &amp; PDF Reports
          </h1>
          <p className="text-sm sm:text-base" style={{ color: 'var(--color-text-secondary)' }}>
            Every paid report renders server-side from our canonical Lahiri ephemeris and Ashtakoota
            engines in English, Hindi, or Hinglish—with automatic retry protection.
          </p>
        </div>
        <ChitiLinkButton href="/temples" variant="outline" size="md" className="shrink-0 whitespace-nowrap">
          Explore Temple Pujas →
        </ChitiLinkButton>
      </section>

      {error && <ChitiAlert variant="error" title="Report Error" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {catalog.map((item) => {
          const active = item.slug === selectedSlug;
          return (
            <ChitiCard key={item.id} variant="outlined" padding="md" className="flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <FileText size={20} style={{ color: 'var(--color-brand-primary)' }} />
                  <ChitiBadge variant={active ? 'info' : 'default'}>{item.reportMode}</ChitiBadge>
                </div>
                <h2
                  className="text-lg font-bold"
                  style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                >
                  {item.title}
                </h2>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                  {item.subtitle}
                </p>
                <ul className="space-y-1 text-xs list-disc pl-4" style={{ color: 'var(--color-text-secondary)' }}>
                  {(item.features ?? []).map((f: string) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-4 mt-4 flex items-center justify-between border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
                <div className="text-lg font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                  ₹{item.priceInr}
                </div>
                <ChitiButton
                  size="sm"
                  variant={active ? 'primary' : 'outline'}
                  onClick={() => setSelectedSlug(item.slug)}
                >
                  {active ? 'Selected' : 'Select Report'}
                </ChitiButton>
              </div>
            </ChitiCard>
          );
        })}
      </div>

      {activeProduct && (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title={`Configure ${activeProduct.title} (₹${activeProduct.priceInr})`}
            description="Choose a saved Birth Profile or enter exact birth details cleanly."
          />
          <form onSubmit={handleOrderReport}>
            <ChitiCard.Body>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ChitiSelect
                    label="Report Language"
                    value={locale}
                    onChange={setLocale}
                    options={[
                      { value: 'en', label: 'English (EN)' },
                      { value: 'hi', label: 'Hindi · हिन्दी (HI)' },
                      { value: 'hi-en', label: 'Bilingual Hinglish (HI-EN)' },
                    ]}
                  />
                  {profiles.length > 0 && (
                    <ChitiSelect
                      label="Use Saved Birth Profile"
                      value={personId}
                      onChange={(pid) => {
                        setPersonId(pid);
                        const p = profiles.find((x) => x.id === pid);
                        if (p) {
                          setSubjectName(p.displayName || '');
                          if (p.birthDate) setBirthDate(p.birthDate);
                          if (p.birthTime) setBirthTime(p.birthTime);
                          if (p.birthPlace) setBirthPlace(p.birthPlace);
                        }
                      }}
                      options={[
                        { value: '', label: 'Manual Birth Entry' },
                        ...profiles.map((p) => ({ value: p.id, label: `${p.displayName} (${p.relationType})` })),
                      ]}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <ChitiInput
                    label="Subject Full Name"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="e.g. Ananya Verma"
                    required
                  />
                  <ChitiInput
                    label="Birth Date"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    required
                  />
                  <ChitiInput
                    label="Birth Time"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    required
                  />
                  <ChitiInput
                    label="Birth City"
                    value={birthPlace}
                    onChange={(e) => setBirthPlace(e.target.value)}
                    required
                  />
                </div>

                {activeProduct.reportType === 'MILAN_DOSSIER' && (
                  <div
                    className="p-4 rounded-xl space-y-3"
                    style={{
                      background: 'var(--color-surface-2)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    <div className="text-xs font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                      Partner Birth Details (For 36-Guna Ashtakoota Milan)
                    </div>
                    {profiles.length > 0 && (
                      <ChitiSelect
                        label="Partner Saved Profile (Optional)"
                        value={partnerPersonId}
                        onChange={(pid) => {
                          setPartnerPersonId(pid);
                          const p = profiles.find((x) => x.id === pid);
                          if (p) {
                            if (p.birthDate) setPartnerBirthDate(p.birthDate);
                            if (p.birthTime) setPartnerBirthTime(p.birthTime);
                            if (p.birthPlace) setPartnerBirthPlace(p.birthPlace);
                          }
                        }}
                        options={[
                          { value: '', label: 'Manual Partner Details' },
                          ...profiles.map((p) => ({ value: p.id, label: p.displayName })),
                        ]}
                      />
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <ChitiInput
                        label="Partner Birth Date"
                        type="date"
                        value={partnerBirthDate}
                        onChange={(e) => setPartnerBirthDate(e.target.value)}
                        required
                      />
                      <ChitiInput
                        label="Partner Birth Time"
                        type="time"
                        value={partnerBirthTime}
                        onChange={(e) => setPartnerBirthTime(e.target.value)}
                        required
                      />
                      <ChitiInput
                        label="Partner Birth City"
                        value={partnerBirthPlace}
                        onChange={(e) => setPartnerBirthPlace(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                )}
              </div>
            </ChitiCard.Body>
            <ChitiCard.Footer>
              <ChitiButton type="submit" variant="primary" size="md" disabled={busy}>
                {busy
                  ? 'Creating Report Order...'
                  : authenticated
                  ? `Order & Pay ₹${activeProduct.priceInr}`
                  : 'Sign In to Order Report'}
              </ChitiButton>
            </ChitiCard.Footer>
          </form>
        </ChitiCard>
      )}

      {authenticated && (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="My Purchased Report Library"
            description="Paid dossiers generate verified PDF files stored privately for your account."
          />
          <ChitiCard.Body>
            {orders.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                You have not ordered any paid dossiers yet.
              </p>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{
                      background: 'var(--color-surface-2)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    <div>
                      <div className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                        {ord.product?.title || ord.productId} — {ord.subjectName}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                        ₹{ord.amountInr} · Locale: {ord.locale.toUpperCase()} · Payment: {ord.paymentStatus} ·{' '}
                        {ord.pageCount ? `${ord.pageCount} pages` : ord.status}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ChitiBadge
                        variant={
                          ord.status === 'READY'
                            ? 'success'
                            : ord.status === 'FAILED'
                            ? 'error'
                            : 'warning'
                        }
                      >
                        {ord.status}
                      </ChitiBadge>
                      {ord.status === 'READY' && (
                        <a
                          href={`/api/v2/reports/orders/${ord.id}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                          style={{
                            background: 'var(--color-brand-primary)',
                            color: '#FFFFFF',
                            textDecoration: 'none',
                          }}
                        >
                          <Download size={14} />
                          Download PDF
                        </a>
                      )}
                      {ord.paymentStatus === 'PAID' && ord.status !== 'READY' && (
                        <ChitiButton size="sm" variant="outline" onClick={() => void handleRetry(ord.id)}>
                          <RefreshCw size={13} />
                          Retry PDF
                        </ChitiButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ChitiCard.Body>
        </ChitiCard>
      )}

      <ChitiModal open={Boolean(checkoutData)} onClose={() => setCheckoutData(null)} size="md">
        <ChitiModal.Header
          title="Paid Report Checkout"
          description="Your PDF report generates automatically on server immediately after cryptographic payment verification."
          onClose={() => setCheckoutData(null)}
        />
        <ChitiModal.Body>
          {checkoutData && (
            <div className="space-y-3 text-sm">
              <ChitiAlert
                variant="info"
                title={`Gateway Mode: ${checkoutData.razorpay.mode}`}
                description="Use Razorpay Checkout or server-signed verification to unlock PDF download."
              />
              <div className="p-3 rounded-lg font-mono text-xs space-y-1" style={{ background: 'var(--color-surface-2)' }}>
                <div><strong>Report Order:</strong> {checkoutData.order.id}</div>
                <div><strong>Razorpay Order:</strong> {checkoutData.razorpay.orderId}</div>
                <div><strong>Amount:</strong> ₹{checkoutData.order.amountInr}</div>
              </div>
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <ShieldCheck size={14} style={{ color: 'var(--color-status-success)' }} />
                <span>Protected Delivery: Automatic server retry is included if generation encounters an interruption.</span>
              </div>
            </div>
          )}
        </ChitiModal.Body>
        <ChitiModal.Footer>
          <ChitiButton variant="secondary" size="sm" onClick={() => setCheckoutData(null)}>
            Close
          </ChitiButton>
        </ChitiModal.Footer>
      </ChitiModal>
    </div>
  );
}
