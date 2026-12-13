import type { Metadata } from 'next';
import './globals.css';
import { V2AppShell } from '@/components/V2AppShell';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://cosmictantra.chiti.tech';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'CosmicTantra — Deterministic Vedic Jyotish, Kashi Sahayak & Verified Astrologers',
    template: '%s | CosmicTantra',
  },
  description:
    'Sacred Editorial Vedic astrology workspace built in Kashi: deterministic Janma Kundli, D1–D60 Shodashavarga, Vimshottari Dasha, Panchang, Ashtakoota Milan, Kashi Sahayak & identity-verified Vedic scholars.',
  keywords: [
    'CosmicTantra',
    'Vedic Astrology',
    'Janma Kundli',
    'Vimshottari Dasha',
    'Panchang',
    'Ashtakoota Milan',
    'Kashi Sahayak',
    'Verified Astrologers',
    'Muhurat Finder',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: '/',
    siteName: 'CosmicTantra',
    title: 'CosmicTantra — Authentic Vedic Jyotish & Kashi Sahayak',
    description:
      'Deterministic Lahiri Sidereal Jyotish, canonical Granth provenance, and verified human scholar consultations.',
    images: [
      {
        url: '/varanasi-ghats-hero.jpg',
        width: 1200,
        height: 675,
        alt: 'Sacred Ghats of Kashi — CosmicTantra Heritage',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CosmicTantra — Authentic Vedic Jyotish & Kashi Sahayak',
    description:
      'Deterministic Janma Kundli, Panchang, Dasha, Milan, Kashi Sahayak & identity-verified Vedic astrologers.',
    images: ['/varanasi-ghats-hero.jpg'],
  },
  alternates: {
    canonical: '/',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-brand="cosmictantra" data-theme="light" className="light">
      <body>
        <V2AppShell>{children}</V2AppShell>
      </body>
    </html>
  );
}
