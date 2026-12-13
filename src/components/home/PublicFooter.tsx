import React from 'react';
import Link from 'next/link';
import { PhoneCall, ShieldCheck } from 'lucide-react';

export function PublicFooter() {
  return (
    <footer
      aria-label="Site Footer"
      className="mt-16"
      style={{
        background: 'linear-gradient(180deg, #270C38 0%, #170826 100%)',
        color: '#F3EAF7',
        borderTop: '1px solid rgba(212, 175, 55, 0.3)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: 'rgba(255, 248, 233, 0.1)',
                  border: '1px solid rgba(255, 231, 172, 0.45)',
                }}
              >
                <img
                  src="/cosmictantra_mark.svg"
                  alt="CosmicTantra"
                  className="w-7 h-7 object-contain"
                />
              </span>
              <div>
                <div
                  className="text-lg font-bold tracking-tight"
                  style={{ fontFamily: 'var(--font-editorial)', color: '#FFFFFF' }}
                >
                  CosmicTantra
                </div>
                <div className="text-[11px]" style={{ color: '#FFE7AC' }}>
                  काशी · Lahiri Sidereal Jyotish
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: '#D9C6E2' }}>
              Technology-assisted Vedic astrology crafted with respect for classical Jyotish
              computation, verbatim Granth provenance, and personal family privacy.
            </p>
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 231, 172, 0.28)',
                color: '#FFE7AC',
              }}
            >
              <ShieldCheck size={13} aria-hidden="true" />
              <span>Server-Verified Ephemeris &amp; Consent</span>
            </div>
          </div>

          {/* Jyotish Studios */}
          <div className="space-y-3">
            <h2
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: '#FFE7AC' }}
            >
              Jyotish Studios
            </h2>
            <ul className="space-y-2 text-xs">
              {[
                { href: '/kundli', label: 'Janma Kundli & D1–D60' },
                { href: '/dasha', label: '120-Year Dasha Timeline' },
                { href: '/panchang', label: 'Daily Drik & Festival Panchang' },
                { href: '/muhurat', label: 'Personal Muhurat Finder' },
                { href: '/milan', label: '36-Guna Ashtakoota Milan' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:underline focus:underline"
                    style={{ color: '#EADDF0' }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Kashi Wisdom & Consultations */}
          <div className="space-y-3">
            <h2
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: '#FFE7AC' }}
            >
              Kashi &amp; Scholars
            </h2>
            <ul className="space-y-2 text-xs">
              {[
                { href: '/kashi', label: 'Kashi Sahayak AI Workspace' },
                { href: '/granth', label: 'Granth Scripture Library' },
                { href: '/aarti-stotra', label: 'Aarti & Stotra Sanctuary' },
                { href: '/darshan', label: 'Live Sacred Darshan' },
                { href: '/guru', label: 'Vedic Scriptural Reference' },
                { href: '/astrologers', label: 'Verified Astrologer Directory' },
                { href: '/temples', label: 'Verified Temples & Sankalpa Puja' },
                { href: '/reports', label: 'Paid Scholar PDF Reports' },
                { href: '/astrologer/apply', label: 'Apply as a Scholar' },
                { href: '/partner/apply', label: 'Register a Temple Partner' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:underline focus:underline"
                    style={{ color: '#EADDF0' }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal, Trust & Seeker Continuity */}
          <div className="space-y-3">
            <h2
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: '#FFE7AC' }}
            >
              Account &amp; Governance
            </h2>
            <ul className="space-y-2 text-xs">
              {[
                { href: '/dashboard', label: 'Cosmic Dashboard' },
                { href: '/profiles', label: 'Family Birth Profiles' },
                { href: '/bookings', label: 'My Bookings & Sessions' },
                { href: '/methodology', label: 'Calculation Methodology' },
                { href: '/privacy', label: 'Privacy & Data Consent' },
                { href: '/terms', label: 'Terms & Ethical Pledge' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:underline focus:underline"
                    style={{ color: '#EADDF0' }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Honest Disclosure & Helpline Row */}
        <div
          className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px]"
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            color: '#CDB8D2',
          }}
        >
          <p>
            © {new Date().getFullYear()} CosmicTantra · Spiritual guidance complements, never
            replaces, qualified medical, legal, or psychiatric care.
          </p>
          <p className="inline-flex items-center gap-1.5" style={{ color: '#FFE7AC' }}>
            <PhoneCall size={13} aria-hidden="true" />
            <span>24/7 Wellbeing Helpline (India Tele-MANAS): 14416</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
