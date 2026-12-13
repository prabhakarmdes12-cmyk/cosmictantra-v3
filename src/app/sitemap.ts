import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://cosmictantra.chiti.tech';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes: Array<{ path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' }> = [
    { path: '/', priority: 1.0, changeFrequency: 'daily' },
    { path: '/kashi', priority: 0.9, changeFrequency: 'daily' },
    { path: '/granth', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/granth/adhyayan', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/aarti-stotra', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/granth/bhagavad-gita', priority: 0.85, changeFrequency: 'monthly' },
    { path: '/granth/ramcharitmanas', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/kundli', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/panchang', priority: 0.9, changeFrequency: 'daily' },
    { path: '/milan', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/dasha', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/muhurat', priority: 0.85, changeFrequency: 'daily' },
    { path: '/darshan', priority: 0.8, changeFrequency: 'daily' },
    { path: '/astrologers', priority: 0.9, changeFrequency: 'daily' },
    { path: '/temples', priority: 0.9, changeFrequency: 'daily' },
    { path: '/reports', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/astrologers/join', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/astrologer/apply', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/partner/apply', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/methodology', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/privacy', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.5, changeFrequency: 'monthly' },
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
