'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, Compass, Lock, ShieldCheck, Users } from 'lucide-react';
import {
  ChitiAlert,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiStepper,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');

  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otp, setOtp] = useState('');
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v2/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          purpose: 'LOGIN',
          email: email.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not request OTP.');
        return;
      }
      setPhone(data.phone);
      setDevPreviewCode(data.devPreviewCode ?? null);
      const via =
        data.deliveryChannel === 'EMAIL_RESEND'
          ? ` (delivered to ${email.trim()})`
          : data.deliveryChannel === 'WHATSAPP'
            ? ' via WhatsApp'
            : data.deliveryChannel === 'WEBHOOK'
              ? ' via secure OTP webhook'
              : '';
      setStatusMessage(`OTP sent to ${data.phone}${via}. Valid for 5 minutes.`);
      setStep('OTP');
    } catch {
      setError('Network error while requesting OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v2/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          otp,
          purpose: 'LOGIN',
          displayName: displayName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'OTP verification failed.');
        return;
      }
      const target = nextPath && nextPath.startsWith('/') ? nextPath : '/profiles';
      router.push(target);
      router.refresh();
    } catch {
      setError('Network error while verifying OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Column: Reference Sacred Kashi Twilight Hero */}
      <section
        className="order-2 lg:order-1 lg:col-span-6 relative overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12"
        style={{
          backgroundImage: 'url(/varanasi-ghats-hero.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: '#FFFFFF',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgba(28, 10, 48, 0.94) 0%, rgba(75, 18, 109, 0.85) 55%, rgba(28, 14, 46, 0.90) 100%)',
          }}
        />

        <div className="relative z-10 space-y-6 max-w-xl">
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: '#FFE7AC' }}
            >
              Join CosmicTantra
            </span>
            <span className="h-px flex-1 max-w-[80px]" style={{ background: 'rgba(255, 231, 172, 0.4)' }} />
          </div>

          <h1
            className="text-3xl sm:text-5xl font-bold leading-tight"
            style={{ fontFamily: 'var(--font-editorial)', color: '#FFFFFF' }}
          >
            Begin Your Cosmic Journey
          </h1>

          <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#EADDF0' }}>
            Sign in with your mobile number to explore authentic Vedic birth charts, daily Panchang
            guidance, Kashi Sahayak spiritual wisdom, and verified astrologer consultations.
          </p>

          <ul className="space-y-4 pt-2">
            {[
              {
                icon: Compass,
                title: 'Your Personal Kundli',
                desc: 'Deterministic Lahiri Sidereal charts, Vargas D1–D60, and Dashas.',
              },
              {
                icon: CalendarDays,
                title: 'Daily Guidance & Panchang',
                desc: 'Tithi endings, festival calendar, Rahu Kaal, and auspicious Muhurta.',
              },
              {
                icon: Users,
                title: 'Consult Verified Astrologers',
                desc: 'Video, audio, and chat sessions with identity-verified scholars.',
              },
              {
                icon: ShieldCheck,
                title: 'Private & Confidential',
                desc: 'Family birth charts stay strictly protected under your ownership.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3.5">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      background: 'rgba(255, 231, 172, 0.14)',
                      border: '1px solid rgba(255, 231, 172, 0.35)',
                      color: '#FFE7AC',
                    }}
                  >
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: '#FFFFFF' }}>
                      {item.title}
                    </div>
                    <div className="text-xs leading-relaxed" style={{ color: '#DECDE6' }}>
                      {item.desc}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Bottom Trust Footer */}
        <div
          className="relative z-10 mt-8 pt-5 grid grid-cols-3 gap-4 text-xs"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.16)', color: '#F3EAF7' }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} style={{ color: '#FFE7AC' }} />
            <span>Trusted Vedic Engines</span>
          </div>
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: '#FFE7AC' }} />
            <span>Verified Scholars</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock size={15} style={{ color: '#FFE7AC' }} />
            <span>Your Data Stays Private</span>
          </div>
        </div>
      </section>

      {/* Right Column: Clean Reference Auth Card */}
      <section
        className="order-1 lg:order-2 lg:col-span-6 flex items-center justify-center p-4 sm:p-8 lg:p-12"
        style={{ background: 'var(--color-background-base)' }}
      >
        <div className="w-full max-w-md space-y-5">
          <ChitiCard variant="elevated" padding="md">
            <ChitiCard.Body>
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <h2
                    className="text-xl sm:text-2xl font-bold"
                    style={{
                      fontFamily: 'var(--font-editorial)',
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    Sign in to CosmicTantra 2.0
                  </h2>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    Quick passwordless mobile OTP verification — new numbers automatically create your
                    seeker profile.
                  </p>
                </div>

                <ChitiStepper
                  currentStep={step === 'PHONE' ? 0 : 1}
                  steps={[
                    { title: 'Mobile Number', description: 'Enter 10-digit mobile' },
                    { title: 'Verify OTP', description: '6-digit confirmation' },
                  ]}
                />

                {error && <ChitiAlert variant="error" title="Authentication Error" description={error} />}
                {statusMessage && (
                  <ChitiAlert variant="success" title="OTP Issued" description={statusMessage} />
                )}
                {devPreviewCode && (
                  <ChitiAlert
                    variant="info"
                    title="Local Test OTP Mode"
                    description={`Use test code: ${devPreviewCode}`}
                  />
                )}

                {step === 'PHONE' ? (
                  <form onSubmit={handleRequestOtp} className="space-y-4">
                    <ChitiInput
                      label="Mobile Number"
                      placeholder="+91 9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      helperText="Enter your 10-digit Indian mobile number or international format."
                      required
                    />
                    <ChitiInput
                      label="Full Name (optional for new accounts)"
                      placeholder="Aarav Sharma"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                    />
                    <ChitiInput
                      label="Email for Free OTP Delivery (optional)"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      helperText="Zero-cost email OTP fallback when SMS/WhatsApp is disabled."
                    />
                    <ChitiButton
                      type="submit"
                      variant="primary"
                      size="md"
                      loading={loading}
                      className="w-full"
                    >
                      Send 6-Digit OTP
                    </ChitiButton>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <ChitiInput
                      label="6-Digit OTP"
                      placeholder="123456"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      maxLength={6}
                      helperText="5 incorrect attempts will temporarily lock this OTP."
                      required
                    />
                    <div className="flex flex-wrap gap-3">
                      <ChitiButton
                        type="submit"
                        variant="primary"
                        size="md"
                        loading={loading}
                        className="flex-1"
                      >
                        Verify &amp; Continue
                      </ChitiButton>
                      <ChitiButton
                        type="button"
                        variant="secondary"
                        size="md"
                        disabled={loading}
                        onClick={() => {
                          setStep('PHONE');
                          setOtp('');
                          setError(null);
                        }}
                      >
                        Change Number
                      </ChitiButton>
                    </div>
                  </form>
                )}

                {/* Bottom Astrologer Recruitment Callout (Reference Design) */}
                <div
                  className="p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3"
                  style={{
                    background: 'var(--color-surface-2)',
                    border: '1px solid var(--color-border-subtle)',
                  }}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      Are you an Astrologer?
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>
                      Apply to join CosmicTantra as a verified practitioner.
                    </div>
                  </div>
                  <ChitiLinkButton href="/astrologers/join" variant="outline" size="sm">
                    Register as Astrologer
                  </ChitiLinkButton>
                </div>
              </div>
            </ChitiCard.Body>
          </ChitiCard>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading sign-in…</div>}>
      <LoginPageContent />
    </Suspense>
  );
}
