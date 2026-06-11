import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/admin/media?q=&type=&status= — moderation list
export async function GET(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim();
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');

    const where: any = {};
    if (type === 'PHOTO' || type === 'VIDEO') where.type = type;
    if (status) where.status = status;
    if (q) where.title = { contains: q, mode: 'insensitive' };

    const media = await prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        author: { select: { username: true, displayName: true } },
        _count: { select: { likes: true, comments: true } },
      },
    });
    return NextResponse.json({ media });
  });
}
