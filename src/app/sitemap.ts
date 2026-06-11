import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/explore`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${base}/collections`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${base}/search`, changeFrequency: 'weekly', priority: 0.5 },
  ];

  try {
    const [media, users] = await Promise.all([
      prisma.media.findMany({
        where: { status: 'PUBLISHED', visibility: 'PUBLIC' },
        select: { slug: true, updatedAt: true },
        take: 5000,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({ where: { status: 'ACTIVE' }, select: { username: true }, take: 1000 }),
    ]);

    return [
      ...staticRoutes,
      ...media.map((m) => ({
        url: `${base}/media/${m.slug}`,
        lastModified: m.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      })),
      ...users.map((u) => ({
        url: `${base}/u/${u.username}`,
        changeFrequency: 'weekly' as const,
        priority: 0.5,
      })),
    ];
  } catch {
    // DB not ready (e.g. during build) — return static routes only.
    return staticRoutes;
  }
}
