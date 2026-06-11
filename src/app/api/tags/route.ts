import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/tags?popular=1 — public tag list
export async function GET(req: Request) {
  return handle(async () => {
    const popular = new URL(req.url).searchParams.get('popular');
    const tags = await prisma.tag.findMany({
      orderBy: popular ? { media: { _count: 'desc' } } : { name: 'asc' },
      take: popular ? 30 : 200,
      include: { _count: { select: { media: true } } },
    });
    return NextResponse.json({
      tags: tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug, count: t._count.media })),
    });
  });
}
