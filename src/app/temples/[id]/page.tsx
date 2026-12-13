'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CheckCircle2, Flame, MapPin, ShieldCheck } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiModal,
  ChitiSelect,
  ChitiSkeleton,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function TempleDetailBookingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [temple, setTemple] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [devoteeName, setDevoteeName] = useState('');
  const [gotra, setGotra] = useState('');
  const [birthNakshatra, setBirthNakshatra] = useState('');
  const [birthRashi, setBirthRashi] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sankalpaIntention, setSankalpaIntention] = useState('');
  const [prasadAddress, setPrasadAddress] = useState('');
  const [checkoutData, setCheckoutData] = useState<{ orderId: string; razorpay: any; amountInr: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, pRes] = await Promise.all([
        fetch(`/api/v2/temples/${params.id}`, { cache: 'no-store' }),
        fetch('/api/v2/profiles', { cache: 'no-store' }).catch(() => null),
      ]);
      const tJson = await tRes.json().catch(() => null);
      if (!tRes.ok || !tJson?.ok) {
        setError(tJson?.error || 'Approved temple not found.');
        return;
      }
      setTemple(tJson.temple);
      if (tJson.temple.services?.[0]?.id) {
        setSelectedServiceId(tJson.temple.services[0].id);
      }
      if (pRes && pRes.ok) {
        const pJson = await pRes.json();
        setProfiles(pJson.profiles ?? []);
      }
    } catch {
      setError('Network error loading temple details.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleProfileChange = (personId: string) => {
    setSelectedPersonId(personId);
    const hit = profiles.find((p) => p.id === personId);
    if (hit && !devoteeName) {
      setDevoteeName(hit.displayName || '');
    }
  };

  const selectedService = (temple?.services ?? []).find((s: any) => s.id === selectedServiceId) ?? null;

  const handleBookPuja = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!temple || !selectedService) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v2/puja/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerId: temple.id,
          serviceId: selectedService.id,
          pjosPersonId: selectedPersonId || null,
          devoteeName,
          gotra,
          birthNakshatra,
          birthRashi,
          preferredDate,
          sankalpaIntention,
          prasadAddress,
        }),
      });
      if (res.status === 401) {
        router.push(`/login?next=/temples/${temple.id}`);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not create Sankalpa Puja booking.');
        return;
      }
      const coRes = await fetch(`/api/v2/puja/orders/${json.order.id}/checkout`, {
        method: 'POST',
      });
      const coJson = await coRes.json();
      if (!coRes.ok || !coJson.ok) {
        setError(coJson.error || 'Could not initialize payment order.');
        return;
      }
      setCheckoutData({
        orderId: json.order.id,
        razorpay: coJson.order,
        amountInr: json.order.amountInr,
      });
    } catch {
      setError('Network error booking Sankalpa Puja.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={320} />;

  if (!temple) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="error" title="Temple Unavailable" description={error || 'Not found or pending verification.'} />
        <ChitiLinkButton href="/temples" variant="outline">
          ← Back to Verified Temples
        </ChitiLinkButton>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChitiLinkButton href="/temples" variant="outline" size="sm">
          ← All Verified Temples
        </ChitiLinkButton>
        <ChitiBadge variant="success">Identity &amp; Trust Verified Shrine</ChitiBadge>
      </div>

      <section
        className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        style={{
          background: 'var(--color-surface-1)',
          border: '1px solid var(--color-border-subtle)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <div className="lg:col-span-5 relative min-h-[220px]">
          <img
            src={temple.imageUrl || '/images/darshan/kashi-vishwanath.jpg'}
            alt={temple.templeName}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--color-brand-secondary)' }}>
            <Flame size={14} />
            <span>
              {temple.deity} {temple.tradition ? `· ${temple.tradition}` : ''}
            </span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            {temple.templeName}
          </h1>
          <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--color-text-secondary)' }}>
            <MapPin size={14} />
            <span>
              {temple.city}, {temple.state} · Head Priest: <strong>{temple.priestName}</strong>
            </span>
          </p>
          {temple.description && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
              {temple.description}
            </p>
          )}
        </div>
      </section>

      {error && <ChitiAlert variant="error" title="Booking Error" description={error} onDismiss={() => setError(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header
              title="1. Select Ritual / Puja Service"
              description="Server-verified temple Dakshina & Samagri pricing."
            />
            <ChitiCard.Body>
              {(temple.services ?? []).length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  No Puja services published by this temple yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {temple.services.map((svc: any) => {
                    const selected = svc.id === selectedServiceId;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => setSelectedServiceId(svc.id)}
                        className="w-full text-left p-4 rounded-xl transition-colors"
                        style={{
                          background: selected ? 'var(--color-surface-2)' : 'var(--color-surface-1)',
                          border: selected
                            ? '2px solid var(--color-brand-primary)'
                            : '1px solid var(--color-border-subtle)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                              {svc.title}
                            </div>
                            <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                              {svc.category} · {svc.tithiRule} · {svc.durationLabel}
                            </div>
                          </div>
                          <div className="text-base font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                            ₹{svc.priceInr}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-2 text-[11px]">
                          {svc.includedSamagri && <ChitiBadge variant="success">Samagri Included</ChitiBadge>}
                          {svc.prasadShippingIncluded && <ChitiBadge variant="info">Prasad Shipping</ChitiBadge>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ChitiCard.Body>
          </ChitiCard>
        </div>

        <div className="lg:col-span-7">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header
              title="2. Sankalpa Intake Details"
              description="Link a saved Birth Profile to auto-resolve Janma Nakshatra & Rashi on the server."
            />
            <form onSubmit={handleBookPuja}>
              <ChitiCard.Body>
                <div className="space-y-4">
                  {profiles.length > 0 && (
                    <ChitiSelect
                      label="Attach Family Birth Profile (Optional)"
                      value={selectedPersonId}
                      onChange={handleProfileChange}
                      options={[
                        { value: '', label: 'Enter devotee details manually' },
                        ...profiles.map((p) => ({
                          value: p.id,
                          label: `${p.displayName} (${p.relationType})`,
                        })),
                      ]}
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <ChitiInput
                      label="Devotee / Karta Name"
                      value={devoteeName}
                      onChange={(e) => setDevoteeName(e.target.value)}
                      required
                    />
                    <ChitiInput
                      label="Gotra (Optional)"
                      value={gotra}
                      onChange={(e) => setGotra(e.target.value)}
                      placeholder="e.g. Kashyapa / Bharadwaja"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <ChitiInput
                      label="Janma Nakshatra"
                      value={birthNakshatra}
                      onChange={(e) => setBirthNakshatra(e.target.value)}
                      placeholder="Auto from profile or manual"
                    />
                    <ChitiInput
                      label="Janma Rashi"
                      value={birthRashi}
                      onChange={(e) => setBirthRashi(e.target.value)}
                      placeholder="e.g. Karka / Vrishabha"
                    />
                    <ChitiInput
                      label="Preferred Puja Date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      required
                    />
                  </div>

                  <ChitiTextarea
                    label="Sankalpa Prayer Intention"
                    value={sankalpaIntention}
                    onChange={(e) => setSankalpaIntention(e.target.value)}
                    placeholder="Health, peace, family wellbeing, or ancestral gratitude..."
                    required
                  />

                  {selectedService?.prasadShippingIncluded && (
                    <ChitiTextarea
                      label="Prasad Delivery Address"
                      value={prasadAddress}
                      onChange={(e) => setPrasadAddress(e.target.value)}
                      placeholder="Full postal address & PIN code for temple Prasad dispatch"
                    />
                  )}
                </div>
              </ChitiCard.Body>
              <ChitiCard.Footer>
                <div className="w-full flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--color-text-secondary)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-status-success)' }} />
                    <span>Sacred photo proof uploaded by Priest upon ritual completion</span>
                  </div>
                  <ChitiButton
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={busy || !selectedService}
                  >
                    {busy
                      ? 'Preparing Sankalpa Order...'
                      : selectedService
                      ? `Proceed to Pay ₹${selectedService.priceInr}`
                      : 'Select a Service'}
                  </ChitiButton>
                </div>
              </ChitiCard.Footer>
            </form>
          </ChitiCard>
        </div>
      </div>

      <ChitiModal open={Boolean(checkoutData)} onClose={() => setCheckoutData(null)} size="md">
        <ChitiModal.Header
          title="Sankalpa Puja Payment Checkout"
          description="Order registered on server. Complete Razorpay verification to place your Sankalpa in the temple queue."
          onClose={() => setCheckoutData(null)}
        />
        <ChitiModal.Body>
          {checkoutData && (
            <div className="space-y-4 text-sm">
              <ChitiAlert
                variant="info"
                title={`Gateway Mode: ${checkoutData.razorpay.mode}`}
                description="Payment is confirmed exclusively via cryptographic server-side HMAC verification."
              />
              <div className="p-3 rounded-lg font-mono text-xs space-y-1" style={{ background: 'var(--color-surface-2)' }}>
                <div><strong>Puja Order:</strong> {checkoutData.orderId}</div>
                <div><strong>Razorpay Order:</strong> {checkoutData.razorpay.orderId}</div>
                <div><strong>Amount:</strong> ₹{checkoutData.amountInr} ({checkoutData.razorpay.amountPaise} paise)</div>
              </div>
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <ShieldCheck size={14} style={{ color: 'var(--color-status-success)' }} />
                <span>View your Sankalpa orders &amp; priest ritual proofs under My Bookings.</span>
              </div>
            </div>
          )}
        </ChitiModal.Body>
        <ChitiModal.Footer>
          <ChitiLinkButton href="/bookings" variant="primary" size="sm">
            Go to My Bookings
          </ChitiLinkButton>
          <ChitiButton variant="secondary" size="sm" onClick={() => setCheckoutData(null)}>
            Close
          </ChitiButton>
        </ChitiModal.Footer>
      </ChitiModal>
    </div>
  );
}
