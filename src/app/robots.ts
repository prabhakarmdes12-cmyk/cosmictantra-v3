import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://cosmictantra.chiti.tech';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/sessions/', '/astrologer/earnings', '/astrologer/availability', '/astrologer/profile', '/astrologer/sessions'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
