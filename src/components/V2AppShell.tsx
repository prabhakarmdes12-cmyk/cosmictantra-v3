'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  CalendarDays,
  Compass,
  Flame,
  HeartHandshake,
  LayoutDashboard,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { ChitiBadge, ChitiButton } from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { ShravanProvider } from '@/components/granth/ShravanContext';
import { ShravanMiniPlayer } from '@/components/granth/ShravanMiniPlayer';

export interface ShellSession {
  accountId: string;
  displayName: string | null;
  phone: string | null;
  roles: string[];
  activeRole: string;
}

const TOP_NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/kundli', label: 'Kundli' },
  { href: '/milan', label: 'Matchmaking' },
  { href: '/panchang', label: 'Panchang' },
  { href: '/granth', label: 'Granth' },
  { href: '/kashi', label: 'Kashi Sahayak' },
  { href: '/astrologers', label: 'Astrologers' },
] as const;

const SIDEBAR_CORE_LINKS = [
  { href: '/', label: 'Public Home', icon: Compass },
  { href: '/dashboard', label: 'Cosmic Dashboard', icon: LayoutDashboard },
  { href: '/granth', label: 'Granth Library', icon: BookOpen },
  { href: '/aarti-stotra', label: 'Aarti & Stotra', icon: Flame },
  { href: '/kashi', label: 'Kashi Sahayak', icon: Sparkles },
  { href: '/profiles', label: 'Birth Profiles', icon: Users },
  { href: '/kundli', label: 'Kundli & Dasha', icon: Compass },
  { href: '/dasha', label: 'Dasha Timeline', icon: BookOpen },
  { href: '/panchang', label: 'Panchang', icon: CalendarDays },
  { href: '/muhurat', label: 'Muhurat Finder', icon: CalendarDays },
  { href: '/milan', label: 'Kundli Milan', icon: HeartHandshake },
  { href: '/darshan', label: 'Live Darshan', icon: Flame },
  { href: '/guru', label: 'AI Guru', icon: BookOpen },
] as const;

const SIDEBAR_MARKETPLACE_LINKS = [
  { href: '/astrologers', label: 'Find Astrologer', icon: UserCheck },
  { href: '/temples', label: 'Temples & Puja', icon: Flame },
  { href: '/reports', label: 'Paid PDF Reports', icon: BookOpen },
  { href: '/bookings', label: 'My Bookings & Pujas', icon: Video },
  { href: '/notifications', label: 'Notifications', icon: Sparkles },
  { href: '/astrologers/join', label: 'Become an Astrologer', icon: ShieldCheck },
  { href: '/partner/apply', label: 'Become a Temple Partner', icon: Flame },
] as const;

export function V2AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [session, setSession] = useState<ShellSession | null>(null);

  useEffect(() => {
    document.documentElement.dataset.brand = 'cosmictantra';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('light', !dark);
  }, [dark]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    fetch('/api/v2/auth/session', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setSession(data?.authenticated ? data.session : null);
      })
      .catch(() => {
        if (active) setSession(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/v2/auth/logout', { method: 'POST' });
    setSession(null);
    router.push('/login');
    router.refresh();
  };

  const isAuthFullBleed = pathname === '/login';
  const isFullBleedLanding = pathname === '/';
  const hasAstrologerRole = Boolean(
    session?.roles?.some((r) => r === 'ASTROLOGER' || r === 'ADMIN')
  );
  const hasPartnerRole = Boolean(
    session?.roles?.some((r) => r === 'PARTNER' || r === 'ADMIN')
  );
  const hasAdminRole = Boolean(
    session?.roles?.some((r) => r === 'ADMIN' || r === 'SUPPORT_OPERATOR')
  );

  const isLinkActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/astrologers') {
      return pathname === '/astrologers' || (pathname.startsWith('/astrologers/') && !pathname.startsWith('/astrologers/join'));
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between gap-6">
      <div className="space-y-5">
        {/* Identity Panel */}
        <div
          className="flex items-center gap-3 px-3 pb-4"
          style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.16)' }}
        >
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
            style={{
              background: 'linear-gradient(135deg, #FFC56E 0%, #BD5E3D 100%)',
              color: '#251347',
            }}
          >
            {(session?.displayName || session?.phone || 'CT').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate" style={{ color: '#FFFFFF' }}>
              {session?.displayName || session?.phone || 'CosmicTantra Seeker'}
            </div>
            <div className="text-xs truncate" style={{ color: '#D9C6E2' }}>
              {session ? `${session.activeRole} Workspace` : 'Guest Sanctuary'}
            </div>
          </div>
        </div>

        {/* Core Jyotish & Spiritual Navigation */}
        <div className="space-y-1">
          <div
            className="px-3 text-[11px] font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: '#CDB8D2' }}
          >
            Jyotish &amp; Wisdom
          </div>
          {SIDEBAR_CORE_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isLinkActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                style={{
                  background: active ? '#FFFFFF' : 'transparent',
                  color: active ? '#3C1457' : '#F7EAF8',
                  fontWeight: active ? 700 : 500,
                  textDecoration: 'none',
                  boxShadow: active ? '0 2px 10px rgba(0, 0, 0, 0.18)' : 'none',
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Consultations & Onboarding */}
        <div className="space-y-1">
          <div
            className="px-3 text-[11px] font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: '#CDB8D2' }}
          >
            Consultations
          </div>
          {SIDEBAR_MARKETPLACE_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isLinkActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                style={{
                  background: active ? '#FFFFFF' : 'transparent',
                  color: active ? '#3C1457' : '#F7EAF8',
                  fontWeight: active ? 700 : 500,
                  textDecoration: 'none',
                  boxShadow: active ? '0 2px 10px rgba(0, 0, 0, 0.18)' : 'none',
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {hasAstrologerRole && (
            <>
              <Link
                href="/astrologer/sessions"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/astrologer/sessions') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/astrologer/sessions') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/astrologer/sessions') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <Video size={16} />
                <span>My Sessions</span>
              </Link>
              <Link
                href="/astrologer/availability"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/astrologer/availability') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/astrologer/availability') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/astrologer/availability') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <CalendarDays size={16} />
                <span>Availability &amp; Express</span>
              </Link>
              <Link
                href="/astrologer/profile"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/astrologer/profile') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/astrologer/profile') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/astrologer/profile') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <UserCheck size={16} />
                <span>Profile &amp; Pricing</span>
              </Link>
              <Link
                href="/astrologer/earnings"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/astrologer/earnings') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/astrologer/earnings') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/astrologer/earnings') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <Sparkles size={16} />
                <span>Earnings &amp; Payouts</span>
              </Link>
            </>
          )}

          {hasPartnerRole && (
            <Link
              href="/partner/dashboard"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
              style={{
                background: isLinkActive('/partner/dashboard') ? '#FFFFFF' : 'transparent',
                color: isLinkActive('/partner/dashboard') ? '#3C1457' : '#F7EAF8',
                fontWeight: isLinkActive('/partner/dashboard') ? 700 : 500,
                textDecoration: 'none',
              }}
            >
              <Flame size={16} />
              <span>Temple Partner Portal</span>
            </Link>
          )}

          {hasAdminRole && (
            <>
              <Link
                href="/admin/verification"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/admin/verification') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/admin/verification') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/admin/verification') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <ShieldCheck size={16} />
                <span>Verification Queue</span>
              </Link>
              <Link
                href="/admin/partners"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/admin/partners') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/admin/partners') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/admin/partners') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <Flame size={16} />
                <span>Temple Queue</span>
              </Link>
              <Link
                href="/admin/commerce"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/admin/commerce') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/admin/commerce') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/admin/commerce') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <LayoutDashboard size={16} />
                <span>Admin Commerce</span>
              </Link>
              <Link
                href="/admin/analytics"
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/admin/analytics') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/admin/analytics') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/admin/analytics') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <Sparkles size={16} />
                <span>Launch Analytics</span>
              </Link>
              <Link
                href="/admin/granth"
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                style={{
                  background: isLinkActive('/admin/granth') ? '#FFFFFF' : 'transparent',
                  color: isLinkActive('/admin/granth') ? '#3C1457' : '#F7EAF8',
                  fontWeight: isLinkActive('/admin/granth') ? 700 : 500,
                  textDecoration: 'none',
                }}
              >
                <BookOpen size={16} />
                <span>Granth Editorial</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Reference-style Bottom Sacred Varanasi Artwork Accent */}
      <div
        className="rounded-xl overflow-hidden relative"
        style={{
          border: '1px solid rgba(255, 231, 172, 0.28)',
          background: 'rgba(255, 255, 255, 0.06)',
        }}
      >
        <img
          src="/varanasi-ghats-hero.jpg"
          alt="Sacred Ghats of Kashi"
          className="w-full h-24 object-cover opacity-80"
        />
        <div
          className="p-2.5 text-xs space-y-0.5"
          style={{
            background: 'linear-gradient(180deg, rgba(29,17,62,0.75) 0%, #1D113E 100%)',
          }}
        >
          <div className="font-semibold" style={{ color: '#FFE7AC' }}>
            Vedic Lineage · Verified Tools
          </div>
          <div className="text-[11px]" style={{ color: '#EADDF0' }}>
            Lahiri calculations &amp; private birth vaults.
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <ShravanProvider>
      <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="ct-skip-link">
        Skip to main content
      </a>
      {/* Sticky Single-Row Header (Reference 64-66px bar) */}
      <header
        className="h-16 sticky top-0 z-50 flex items-center"
        style={{
          background: 'var(--color-surface-1)',
          borderBottom: '1px solid var(--color-border-subtle)',
        }}
      >
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 flex items-center justify-between gap-3 lg:gap-6">
          {/* Left: Hamburger + Official Logo Lockup */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-label="Open workspace navigation"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
                background: 'var(--color-surface-2)',
              }}
            >
              <Menu size={18} />
            </button>

            <Link
              href="/"
              className="flex items-center gap-2.5 shrink-0"
              style={{ textDecoration: 'none' }}
            >
              <img
                src="/cosmictantra_mark.svg"
                alt="CosmicTantra Emblem"
                className="w-8 h-8 object-contain"
              />
              <div className="leading-tight">
                <div
                  className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap"
                  style={{
                    fontFamily: 'var(--font-editorial)',
                    color: 'var(--color-brand-primary)',
                  }}
                >
                  CosmicTantra
                </div>
                <div
                  className="hidden sm:block text-[10px] whitespace-nowrap"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  Vedic Astrology for Life&apos;s Journey
                </div>
              </div>
            </Link>
          </div>

          {/* Center: Clean Single-Row Nav (Desktop lg+) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-0.5 text-xs xl:text-sm font-medium"
          >
            {TOP_NAV_LINKS.map((item) => {
              const active = isLinkActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-2.5 xl:px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors"
                  style={{
                    color: active ? 'var(--color-brand-primary)' : 'var(--color-text-secondary)',
                    background: active
                      ? 'color-mix(in srgb, var(--color-brand-primary) 10%, transparent)'
                      : 'transparent',
                    fontWeight: active ? 600 : 500,
                    textDecoration: 'none',
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Practitioner CTA Pill + Theme Switch + Session/Sign-In */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:block">
              <ChitiLinkButton href="/astrologers/join" variant="outline" size="sm">
                Become an Astrologer
              </ChitiLinkButton>
            </div>

            <button
              type="button"
              aria-label="Toggle dark or daylight theme"
              onClick={() => setDark((d) => !d)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-colors"
              style={{
                background: dark ? '#1C1F33' : '#FFF7E7',
                color: dark ? '#FFE7AC' : '#4B126D',
                borderColor: dark ? 'rgba(212, 175, 55, 0.35)' : 'rgba(142, 111, 29, 0.35)',
              }}
            >
              {dark ? <Moon size={14} /> : <Sun size={14} />}
              <span>{dark ? 'Night' : 'Day'}</span>
            </button>

            {session ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex">
                  <ChitiBadge variant="info">{session.activeRole}</ChitiBadge>
                </span>
                <ChitiButton variant="ghost" size="sm" onClick={handleLogout}>
                  Sign out
                </ChitiButton>
              </div>
            ) : (
              !isAuthFullBleed && (
                <ChitiLinkButton href="/login" variant="primary" size="sm">
                  Sign In
                </ChitiLinkButton>
              )
            )}
          </div>
        </div>
      </header>

      {/* Body Layout: Split Full-Bleed for /login vs Reference 2-Tier Sidebar + Stage */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile Workspace Navigation"
            className="relative z-10 w-72 max-w-[85vw] h-full overflow-y-auto p-4"
            style={{
              background: 'linear-gradient(175deg, #351044 0%, #4E135C 65%, #1D113E 100%)',
              color: '#FFFFFF',
            }}
          >
            <div className="flex justify-end mb-2">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg"
                style={{ color: '#FFFFFF', background: 'rgba(255,255,255,0.12)' }}
              >
                <X size={18} />
              </button>
            </div>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {isAuthFullBleed || isFullBleedLanding ? (
        <main id="main-content" className="flex-1 w-full">
          {children}
        </main>
      ) : (
        <div className="flex-1 flex w-full max-w-[1600px] mx-auto">
          {/* Desktop Permanent Violet-Plum Sidebar */}
          <aside
            aria-label="Workspace Navigation"
            className="hidden lg:block w-64 shrink-0 p-4"
            style={{
              background: 'linear-gradient(175deg, #351044 0%, #4E135C 65%, #1D113E 100%)',
              color: '#FFFFFF',
            }}
          >
            <div className="sticky top-20">{renderSidebarContent()}</div>
          </aside>

          {/* Main Workspace Content Stage */}
          <main id="main-content" className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-6 pb-24">
            {children}
          </main>
        </div>
      )}
      <ShravanMiniPlayer />
      </div>
    </ShravanProvider>
  );
}
