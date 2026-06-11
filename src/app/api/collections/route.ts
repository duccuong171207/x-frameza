import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireActiveUser, handle } from '@/lib/rbac';
import { collectionSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// GET /api/collections?owner=username — list public (and own) collections
export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url);
    const owner = url.searchParams.get('owner');
    const me = await getSessionUser();

    const where: any = {};
    if (owner) where.owner = { username: owner };
    // Show public collections; include private only if they belong to the viewer.
    if (!me) {
      where.isPublic = true;
    } else {
      where.OR = [{ isPublic: true }, { ownerId: me.id }];
    }

    const collections = await prisma.collection.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        _count: { select: { items: true } },
        items: { take: 1, orderBy: { position: 'asc' }, include: { media: { select: { thumbnailUrl: true } } } },
      },
    });

    return NextResponse.json({
      collections: collections.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        isPublic: c.isPublic,
        coverUrl: c.coverUrl || c.items[0]?.media.thumbnailUrl || null,
        owner: c.owner,
        itemCount: c._count.items,
      })),
    });
  });
}

// POST /api/collections — create
export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireActiveUser();
    const data = collectionSchema.parse(await req.json());
    const collection = await prisma.collection.create({
      data: {
        name: data.name,
        slug: uniqueSlug(data.name),
        description: data.description ?? null,
        isPublic: data.isPublic ?? true,
        ownerId: me.id,
      },
    });
    return NextResponse.json(collection, { status: 201 });
  });
}
