import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, handle } from '@/lib/rbac';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// GET /api/admin/comments?q= — moderation list
export async function GET(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const q = new URL(req.url).searchParams.get('q')?.trim();
    const comments = await prisma.comment.findMany({
      where: q ? { body: { contains: q, mode: 'insensitive' } } : {},
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        author: { select: { username: true, displayName: true } },
        media: { select: { id: true, title: true, slug: true } },
      },
    });
    return NextResponse.json({ comments });
  });
}
