import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/admin/stats — dashboard widgets
export async function GET() {
  return handle(async () => {
    await requireAdmin();

    const [users, photos, videos, comments, collections, storageAgg] = await Promise.all([
      prisma.user.count(),
      prisma.media.count({ where: { type: 'PHOTO' } }),
      prisma.media.count({ where: { type: 'VIDEO' } }),
      prisma.comment.count(),
      prisma.collection.count(),
      prisma.media.aggregate({ _sum: { sizeBytes: true } }),
    ]);

    // Daily activity for the last 14 days (media uploads + comments).
    const since = new Date(Date.now() - 14 * 86400_000);
    const [recentMedia, recentComments] = await Promise.all([
      prisma.media.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
      prisma.comment.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    ]);

    const days: Record<string, { uploads: number; comments: number }> = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      days[d] = { uploads: 0, comments: 0 };
    }
    for (const m of recentMedia) {
      const k = m.createdAt.toISOString().slice(0, 10);
      if (days[k]) days[k].uploads++;
    }
    for (const c of recentComments) {
      const k = c.createdAt.toISOString().slice(0, 10);
      if (days[k]) days[k].comments++;
    }

    const recent = await prisma.media.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, type: true, thumbnailUrl: true, slug: true, createdAt: true },
    });

    return NextResponse.json({
      totals: {
        users,
        photos,
        videos,
        media: photos + videos,
        comments,
        collections,
        storageBytes: storageAgg._sum.sizeBytes || 0,
      },
      activity: Object.entries(days).map(([date, v]) => ({ date, ...v })),
      recent,
    });
  });
}
