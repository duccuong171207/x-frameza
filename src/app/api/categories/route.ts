import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/categories — public list with media counts
export async function GET() {
  return handle(async () => {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { media: true } } },
    });
    return NextResponse.json({
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        coverUrl: c.coverUrl,
        count: c._count.media,
      })),
    });
  });
}
