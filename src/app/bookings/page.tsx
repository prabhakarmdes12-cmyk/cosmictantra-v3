'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiModal,
  ChitiSelect,
  ChitiSkeleton,
  ChitiStepper,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

function BookingsPageInner() {
  const searchParams = useSearchParams();
  const initialCheckoutId = searchParams.get('checkout') || '';

  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [pujaOrders, setPujaOrders] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'COMPLETED'>('ALL');
  const [checkoutOrder, setCheckoutOrder] = useState<any>(null);
  const [checkoutBooking, setCheckoutBooking] = useState<any>(null);
  const [reviewBooking, setReviewBooking] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sessionRes = await fetch('/api/v2/auth/session', { cache: 'no-store' });
      const sessionJson = sessionRes.ok ? await sessionRes.json() : null;
      if (!sessionJson?.authenticated) {
        setUnauthenticated(true);
        return;
      }

      const [res, pujaRes] = await Promise.all([
        fetch('/api/v2/bookings', { cache: 'no-store' }),
        fetch('/api/v2/puja/orders', { cache: 'no-store' }).catch(() => null),
      ]);
      if (res.status === 401) {
        setUnauthenticated(true);
        return;
      }
      const json = await res.json();
      setUnauthenticated(false);
      setBookings(json.bookings ?? []);
      if (pujaRes && pujaRes.ok) {
        const pj = await pujaRes.json();
        setPujaOrders(pj.orders ?? []);
      }
    } catch {
      setError('Unable to load consultation bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const startCheckout = useCallback(async (booking: any) => {
    setBusyId(booking.id);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v2/bookings/${booking.id}/checkout`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not initiate Razorpay checkout order.');
        return;
      }
      setCheckoutBooking(booking);
      setCheckoutOrder(json.order);
    } catch {
      setError('Network error while starting checkout.');
    } finally {
      setBusyId(null);
    }
  }, []);

  useEffect(() => {
    if (initialCheckoutId && bookings.length > 0 && !checkoutOrder) {
      const target = bookings.find(
        (b) => b.id === initialCheckoutId && b.paymentStatus === 'PENDING' && b.status !== 'CANCELLED'
      );
      if (target) {
        void startCheckout(target);
      }
    }
  }, [bookings, checkoutOrder, initialCheckoutId, startCheckout]);

  const handleCancel = async (bookingId: string) => {
    setBusyId(bookingId);
    setError(null);
    const res = await fetch(`/api/v2/bookings/${bookingId}`, { method: 'DELETE' });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setError(json?.error || 'Could not cancel booking.');
    } else {
      setSuccess('Pending booking cancelled.');
      await loadBookings();
    }
    setBusyId(null);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    setBusyId(reviewBooking.id);
    setError(null);
    try {
      const res = await fetch(`/api/v2/bookings/${reviewBooking.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: Number(reviewRating),
          comment: reviewComment,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not submit review.');
        return;
      }
      setSuccess('Thank you! Your verified consultation review has been published.');
      setReviewBooking(null);
      setReviewComment('');
      await loadBookings();
    } catch {
      setError('Network error submitting review.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (unauthenticated) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-4">
        <ChitiCard variant="elevated" padding="lg">
          <ChitiCard.Header
            title="Consultations, Sankalpa Pujas & Private Receipts"
            description="Sign in with mobile OTP to access your scheduled consultation rooms, temple puja proof, and downloadable reports."
          />
          <ChitiCard.Body>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 text-xs">
              <div className="p-3.5 rounded-xl border" style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}>
                <div className="font-semibold mb-1" style={{ color: 'var(--color-brand-primary)' }}>1. Verified Slot Booking</div>
                <p style={{ color: 'var(--color-text-secondary)' }}>Join Video, Audio, or Chat rooms directly after Razorpay confirmation.</p>
              </div>
              <div className="p-3.5 rounded-xl border" style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}>
                <div className="font-semibold mb-1" style={{ color: 'var(--color-brand-primary)' }}>2. Temple Sankalpa Proof</div>
                <p style={{ color: 'var(--color-text-secondary)' }}>Track priest completion notes and shrine proof for booked pujas.</p>
              </div>
              <div className="p-3.5 rounded-xl border" style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}>
                <div className="font-semibold mb-1" style={{ color: 'var(--color-brand-primary)' }}>3. Private Summary Vault</div>
                <p style={{ color: 'var(--color-text-secondary)' }}>Review published remedy guidance privately anytime after your call.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <ChitiLinkButton href="/login?next=/bookings" variant="primary">
                Sign in with Mobile OTP
              </ChitiLinkButton>
              <ChitiLinkButton href="/astrologers" variant="outline">
                Browse Astrologers
              </ChitiLinkButton>
              <ChitiLinkButton href="/temples" variant="outline">
                Explore Temple Pujas
              </ChitiLinkButton>
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      </div>
    );
  }

  const paidBookingsCount = bookings.filter((b) => b.paymentStatus === 'PAID').length;
  const filteredBookings = bookings.filter((b) => {
    if (statusFilter === 'PAID') return b.paymentStatus === 'PAID' && b.status !== 'COMPLETED';
    if (statusFilter === 'PENDING') return b.paymentStatus === 'PENDING' && b.status !== 'CANCELLED';
    if (statusFilter === 'COMPLETED') return b.status === 'COMPLETED';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            My Consultations &amp; Payments
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            All consultation payments require server-side Razorpay signature verification before room access unlocks.
          </p>
        </div>

        <ChitiLinkButton href="/astrologers" variant="primary" size="sm">
          Book Consultation
        </ChitiLinkButton>
      </div>

      {/* Booking Lifecycle Progress */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <ChitiStepper
            currentStep={paidBookingsCount > 0 ? 4 : bookings.length > 0 ? 3 : 1}
            steps={[
              { title: 'Choose Scholar', description: 'Verified directory' },
              { title: 'Reserve Slot', description: 'IST availability' },
              { title: 'Birth Intake', description: 'Linked to chart' },
              { title: 'Confirm & Pay', description: 'Server verified' },
              { title: 'Session Complete', description: 'Room & deliverables' },
            ]}
          />
        </ChitiCard.Body>
      </ChitiCard>

      {error && <ChitiAlert variant="error" title="Booking Issue" description={error} onDismiss={() => setError(null)} />}
      {success && <ChitiAlert variant="success" title="Updated" description={success} onDismiss={() => setSuccess(null)} />}

      {/* Filter Pills */}
      {bookings.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: `All (${bookings.length})` },
            {
              id: 'PAID',
              label: `Confirmed (${bookings.filter((b) => b.paymentStatus === 'PAID' && b.status !== 'COMPLETED').length})`,
            },
            {
              id: 'PENDING',
              label: `Pending Payment (${bookings.filter((b) => b.paymentStatus === 'PENDING' && b.status !== 'CANCELLED').length})`,
            },
            {
              id: 'COMPLETED',
              label: `Completed (${bookings.filter((b) => b.status === 'COMPLETED').length})`,
            },
          ].map((tab) => (
            <ChitiButton
              key={tab.id}
              size="sm"
              variant={statusFilter === tab.id ? 'primary' : 'outline'}
              onClick={() => setStatusFilter(tab.id as any)}
            >
              {tab.label}
            </ChitiButton>
          ))}
        </div>
      )}

      {filteredBookings.length === 0 ? (
        <ChitiCard variant="outlined" padding="lg">
          <ChitiCard.Header
            title={bookings.length === 0 ? 'No consultations booked yet' : 'No consultations in this filter'}
            description="Browse verified astrologers to schedule your next consultation."
            action={
              <ChitiLinkButton href="/astrologers" size="sm" variant="primary">
                Find a Scholar
              </ChitiLinkButton>
            }
          />
        </ChitiCard>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((b) => {
            const isPaid = b.paymentStatus === 'PAID' && b.status !== 'CANCELLED';
            return (
              <ChitiCard key={b.id} variant="outlined" padding="md">
                <ChitiCard.Body>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-base" style={{ color: 'var(--color-text-primary)' }}>
                          {b.practitionerDisplayName}
                        </span>
                        <ChitiBadge
                          variant={
                            b.status === 'PAYMENT_VERIFIED' || b.status === 'COMPLETED'
                              ? 'success'
                              : b.status === 'CANCELLED'
                                ? 'error'
                                : 'warning'
                          }
                        >
                          {b.status}
                        </ChitiBadge>
                        <ChitiBadge variant="info">{b.channel}</ChitiBadge>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={13} />
                          {new Date(b.scheduledStartAt).toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CreditCard size={13} />
                          ₹{b.amount} ({b.paymentStatus})
                        </span>
                      </div>

                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        Subject: <strong>{b.customerName}</strong> · Question: {b.customerQuestion}
                      </p>

                      {isPaid && (
                        <div className="inline-flex items-center gap-1.5 text-xs pt-1" style={{ color: 'var(--color-status-success)' }}>
                          <CheckCircle2 size={14} />
                          <span>Booking Confirmed — Join your private room 5 minutes before the slot.</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {isPaid && (
                        <ChitiLinkButton href={`/sessions/${b.id}`} variant="primary" size="sm">
                          Enter Consultation Room
                        </ChitiLinkButton>
                      )}
                      {b.status === 'COMPLETED' && b.paymentStatus === 'PAID' && (
                        <ChitiButton
                          variant="outline"
                          size="sm"
                          onClick={() => setReviewBooking(b)}
                        >
                          Leave Verified Review
                        </ChitiButton>
                      )}
                      {b.paymentStatus === 'PENDING' && b.status !== 'CANCELLED' && (
                        <>
                          <ChitiButton
                            variant="primary"
                            size="sm"
                            loading={busyId === b.id}
                            onClick={() => void startCheckout(b)}
                          >
                            Pay ₹{b.amount}
                          </ChitiButton>
                          <ChitiButton
                            variant="destructive"
                            size="sm"
                            loading={busyId === b.id}
                            onClick={() => void handleCancel(b.id)}
                          >
                            Cancel
                          </ChitiButton>
                        </>
                      )}
                    </div>
                  </div>
                </ChitiCard.Body>
              </ChitiCard>
            );
          })}
        </div>
      )}

      {/* Temple Sankalpa Puja Orders & Completion Proof */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="My Temple Sankalpa Pujas"
          description="Sankalpa rituals booked with verified shrines and uploaded completion proof."
          action={
            <ChitiLinkButton href="/temples" variant="outline" size="sm">
              Browse Temples
            </ChitiLinkButton>
          }
        />
        <ChitiCard.Body>
          {pujaOrders.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              No temple Sankalpa Pujas booked yet.
            </p>
          ) : (
            <div className="space-y-3">
              {pujaOrders.map((po) => (
                <div
                  key={po.id}
                  className="p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    background: 'var(--color-surface-2)',
                    border: '1px solid var(--color-border-subtle)',
                  }}
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm">
                      {po.service?.title || 'Temple Sankalpa'} · {po.partner?.templeName || ''}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      Devotee: {po.devoteeName} · Date: {po.preferredDate} · ₹{po.amountInr} ({po.paymentStatus})
                    </div>
                    {po.proof && (
                      <div className="text-xs" style={{ color: 'var(--color-status-success)' }}>
                        Priest Note: &ldquo;{po.proof.priestNote}&rdquo; · Performed: {po.proof.performedAtIst}
                        {po.proof.prasadTrackingCode ? ` · Prasad Tracking: ${po.proof.prasadTrackingCode}` : ''}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ChitiBadge variant={po.status === 'COMPLETED' ? 'success' : po.paymentStatus === 'PAID' ? 'info' : 'warning'}>
                      {po.status}
                    </ChitiBadge>
                    {po.proof && (
                      <a
                        href={`/api/v2/puja/orders/${po.id}/proof`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                        style={{
                          background: 'var(--color-brand-primary)',
                          color: '#FFFFFF',
                          textDecoration: 'none',
                        }}
                      >
                        View Ritual Proof
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChitiCard.Body>
      </ChitiCard>

      {/* Checkout Order & Payment Summary Modal */}
      <ChitiModal
        open={Boolean(checkoutOrder)}
        onClose={() => {
          setCheckoutOrder(null);
          setCheckoutBooking(null);
        }}
        size="md"
      >
        <ChitiModal.Header
          title="Razorpay Checkout Order Ready"
          description={`Booking ${checkoutBooking?.practitionerDisplayName ?? ''} · Amount ₹${checkoutBooking?.amount ?? ''}`}
          onClose={() => {
            setCheckoutOrder(null);
            setCheckoutBooking(null);
          }}
        />
        <ChitiModal.Body>
          {checkoutOrder && (
            <div className="space-y-4 text-sm">
              <ChitiAlert
                variant="info"
                title={`Gateway Mode: ${checkoutOrder.mode}`}
                description="Order created securely on server. Confirmation occurs only after HMAC signature verification via Razorpay Checkout or Webhook."
              />

              <div
                className="p-3.5 rounded-xl space-y-2 text-xs"
                style={{
                  background: 'var(--color-surface-2)',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <div className="flex justify-between">
                  <span>Consultation Fee</span>
                  <strong>₹{checkoutBooking?.amount ?? ''}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Platform Fee</span>
                  <strong>₹0</strong>
                </div>
                <div className="flex justify-between pt-1.5 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  <span className="font-semibold">Total Payable</span>
                  <strong style={{ color: 'var(--color-brand-primary)' }}>
                    ₹{checkoutBooking?.amount ?? ''}
                  </strong>
                </div>
              </div>

              <div className="p-3 rounded-lg font-mono text-xs space-y-1" style={{ background: 'var(--color-surface-2)' }}>
                <div><strong>Order ID:</strong> {checkoutOrder.orderId}</div>
                <div><strong>Amount:</strong> {checkoutOrder.amountPaise} paise ({checkoutOrder.currency})</div>
                <div><strong>Key ID:</strong> {checkoutOrder.keyId}</div>
              </div>

              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <ShieldCheck size={14} style={{ color: 'var(--color-status-success)' }} />
                <span>Secured by Razorpay HMAC signature verification</span>
              </div>
            </div>
          )}
        </ChitiModal.Body>
        <ChitiModal.Footer>
          <ChitiButton
            variant="secondary"
            onClick={() => {
              setCheckoutOrder(null);
              setCheckoutBooking(null);
            }}
          >
            Close
          </ChitiButton>
        </ChitiModal.Footer>
      </ChitiModal>

      {/* Verified Review Modal (Completed + Paid Sessions Only) */}
      <ChitiModal open={Boolean(reviewBooking)} onClose={() => setReviewBooking(null)} size="sm">
        <ChitiModal.Header
          title={`Review ${reviewBooking?.practitionerDisplayName ?? ''}`}
          description="Only Seekers who completed a paid consultation can publish verified feedback."
          onClose={() => setReviewBooking(null)}
        />
        <form onSubmit={handleSubmitReview}>
          <ChitiModal.Body>
            <div className="space-y-4">
              <ChitiSelect
                label="Rating"
                value={reviewRating}
                onChange={setReviewRating}
                options={[
                  { value: '5', label: '5 ★ — Deeply Insightful & Clear' },
                  { value: '4', label: '4 ★ — Helpful Guidance' },
                  { value: '3', label: '3 ★ — Satisfactory' },
                  { value: '2', label: '2 ★ — Needs Improvement' },
                  { value: '1', label: '1 ★ — Unhelpful' },
                ]}
              />
              <ChitiTextarea
                label="Your Feedback"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how clear and grounded the consultation was..."
                rows={3}
              />
            </div>
          </ChitiModal.Body>
          <ChitiModal.Footer>
            <ChitiButton type="button" variant="secondary" onClick={() => setReviewBooking(null)}>
              Cancel
            </ChitiButton>
            <ChitiButton type="submit" variant="primary" loading={busyId === reviewBooking?.id}>
              Submit Verified Review
            </ChitiButton>
          </ChitiModal.Footer>
        </form>
      </ChitiModal>
    </div>
  );
}

export default function BookingsPage() {
  return (
    <Suspense fallback={<ChitiSkeleton variant="rectangular" height={240} />}>
      <BookingsPageInner />
    </Suspense>
  );
}
