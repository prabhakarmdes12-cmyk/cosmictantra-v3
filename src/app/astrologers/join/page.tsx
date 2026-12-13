'use client';

import React, { useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  IndianRupee,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ChitiBadge, ChitiCard } from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

const BENEFITS = [
  {
    icon: Users,
    title: 'Reach More Seekers',
    desc: 'Connect with verified global and pan-India seekers looking for authentic Vedic guidance.',
  },
  {
    icon: CalendarClock,
    title: 'Manage Your Practice',
    desc: 'Control weekly IST slots, toggle instant Available Now consults, and set fair consultation fees.',
  },
  {
    icon: Award,
    title: 'Grow Your Reputation',
    desc: 'Build lasting trust with an Identity-Verified badge and genuine post-session seeker reviews.',
  },
  {
    icon: IndianRupee,
    title: 'Earn with Confidence',
    desc: 'Transparent 85% practitioner share, server-verified Razorpay checkout, and tracked payouts.',
  },
  {
    icon: LayoutDashboard,
    title: 'All-in-One Workspace',
    desc: 'Video/Audio/Chat rooms, chart pre-reads, consented Kashi handovers, and remedy notes.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Credentials Vault',
    desc: 'Government ID and parampara letters stay encrypted for Admin verification and are never exposed publicly.',
  },
];

const FAQS = [
  {
    q: 'Who can register as an astrologer on CosmicTantra?',
    a: 'Practicing Vedic astrologers (Parashari, KP, Nadi, Vastu, Prashna) age 21+ with valid identity proof and training or lineage credentials.',
  },
  {
    q: 'What documents are required for verification?',
    a: 'Government ID (PAN / masked Aadhaar), a recent portrait, and Jyotish qualification certificate or guru-parampara lineage letter — stored privately.',
  },
  {
    q: 'Can I set my own consultation fees and availability?',
    a: 'Yes. You choose your session fee, duration, weekly IST hours, and can toggle Available Now express slots anytime.',
  },
  {
    q: 'How do payouts work?',
    a: 'Every completed paid session credits 85% (net of a transparent 15% platform fee) to your settlement balance, payable to your verified Bank/UPI account.',
  },
];

export default function AstrologerLandingJoinPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="space-y-8">
      {/* Reference Practitioner Recruiter Hero */}
      <section
        className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{
          background: 'linear-gradient(125deg, #2D0C3E 0%, #4E135C 55%, #1E0E35 100%)',
          border: '1px solid rgba(215, 154, 62, 0.38)',
          color: '#FFFFFF',
        }}
      >
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-4 flex flex-col justify-center">
          <div className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: '#FFE7AC' }}>
            Join CosmicTantra · Onboarding Verified Vedic Scholars
          </div>
          <h1
            className="text-2xl sm:text-4xl font-bold leading-tight"
            style={{ fontFamily: 'var(--font-editorial)', color: '#FFFFFF' }}
          >
            Share Your Astrological Expertise with a Wider Community
          </h1>
          <p className="text-sm sm:text-base max-w-2xl" style={{ color: '#EADDF0' }}>
            A trusted, technology-enabled sanctuary to practice authentic Vedic Jyotish, serve sincere
            seekers, and receive transparent timely payouts.
          </p>

          <div className="flex flex-wrap gap-6 pt-1 text-xs" style={{ color: '#FFE7AC' }}>
            <span>✦ Serious Seekers</span>
            <span>✦ Flexible IST Hours</span>
            <span>✦ 85% Net Earnings Share</span>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <ChitiLinkButton href="/astrologer/apply" variant="primary" size="md">
              Start Astrologer Application →
            </ChitiLinkButton>
            <ChitiLinkButton
              href="/astrologers"
              variant="outline"
              size="md"
              style={{
                color: '#FFFFFF',
                borderColor: 'rgba(255, 231, 172, 0.72)',
                background: 'rgba(255, 255, 255, 0.12)',
              }}
            >
              View Public Directory
            </ChitiLinkButton>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[280px] hidden lg:block">
          <img
            src="/images/avatar/guru_varanasi.jpg"
            alt="Senior Vedic Scholar using CosmicTantra"
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #4E135C 0%, rgba(78, 19, 92, 0.25) 45%, transparent 100%)',
            }}
          />
        </div>
      </section>

      {/* Why Join + Are You Eligible */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <h2
            className="text-xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Why Join CosmicTantra?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <ChitiCard key={b.title} variant="outlined" padding="md">
                  <ChitiCard.Body>
                    <div className="space-y-2">
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center"
                        style={{
                          background: 'var(--color-surface-2)',
                          color: 'var(--color-brand-primary)',
                        }}
                      >
                        <Icon size={18} />
                      </div>
                      <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                        {b.title}
                      </h3>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                        {b.desc}
                      </p>
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <h2
            className="text-xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Are You Eligible?
          </h2>
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Body>
              <ul className="space-y-3 text-xs" style={{ color: 'var(--color-text-primary)' }}>
                {[
                  'Age 21 years or above',
                  'Practicing Vedic or allied Jyotish traditions',
                  'Verifiable training, certificate, or lineage background',
                  'Commitment to ethical, non-fear-based guidance',
                  'Valid government ID & bank KYC details',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--color-status-success)' }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </ChitiCard.Body>
          </ChitiCard>
        </div>
      </div>

      {/* 4-Step Verification Process */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Our Verification Process"
          description="Simple, transparent onboarding with private document review — usually 24–72 hours."
          action={<ChitiBadge variant="info">Zero Onboarding Fee</ChitiBadge>}
        />
        <ChitiCard.Body>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: '1. Register & Apply', desc: 'Sign in with OTP and fill out profile, languages & expertise.' },
              { step: '2. Submit Documents', desc: 'Upload private ID, portrait, and qualification evidence.' },
              { step: '3. Admin Review', desc: 'Our team verifies credentials privately without public leakage.' },
              { step: '4. Go Live & Earn', desc: 'Set IST availability, accept bookings & track payouts.' },
            ].map((s) => (
              <div
                key={s.step}
                className="p-3.5 rounded-xl space-y-1.5"
                style={{
                  background: 'var(--color-surface-2)',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                  <ShieldCheck size={15} />
                  <span>{s.step}</span>
                </div>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* FAQ Accordion */}
      <div className="space-y-3">
        <h2
          className="text-xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
        >
          Frequently Asked Questions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <ChitiCard key={item.q} variant="outlined" padding="sm">
                <ChitiCard.Body>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-2 text-left text-sm font-semibold"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={16} className={isOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                      {item.a}
                    </p>
                  )}
                </ChitiCard.Body>
              </ChitiCard>
            );
          })}
        </div>
      </div>

      {/* Bottom Recruiter Banner */}
      <section
        className="rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4"
        style={{
          background: 'linear-gradient(110deg, #351044 0%, #581478 100%)',
          color: '#FFFFFF',
        }}
      >
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-bold" style={{ fontFamily: 'var(--font-editorial)' }}>
            Ready to Guide, Teach &amp; Serve Sincere Seekers?
          </h3>
          <p className="text-xs sm:text-sm" style={{ color: '#EADDF0' }}>
            Complete your Astrologer application in under 5 minutes.
          </p>
        </div>
        <ChitiLinkButton href="/astrologer/apply" variant="secondary" size="md">
          Become an Astrologer Now →
        </ChitiLinkButton>
      </section>
    </div>
  );
}
