import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { collectionItemSchema } from '@/lib/validators';
import { shapeMedia, mediaCardInclude } from '@/lib/queries';

export const dynamic = 'force-dynamic';

// GET /api/collections/:id — by id or slug, with items
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await getSessionUser();
    const collection = await prisma.collection.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        items: {
          orderBy: { position: 'asc' },
          include: { media: { include: mediaCardInclude(me?.id) } },
        },
      },
    });
    if (!collection) throw new ApiError(404, 'Collection not found.');
    if (!collection.isPublic && collection.ownerId !== me?.id && me?.role !== 'ADMIN') {
      throw new ApiError(404, 'Collection not found.');
    }

    return NextResponse.json({
      id: collection.id,
      name: collection.name,
      slug: collection.slug,
      description: collection.description,
      isPublic: collection.isPublic,
      owner: collection.owner,
      canEdit: !!me && (me.id === collection.ownerId || me.role === 'ADMIN'),
      items: collection.items.map((i) => shapeMedia(i.media)),
    });
  });
}

// POST /api/collections/:id/items — add media (owner only)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const collection = await prisma.collection.findUnique({ where: { id } });
    if (!collection) throw new ApiError(404, 'Collection not found.');
    if (collection.ownerId !== me.id) throw new ApiError(403, 'Not allowed.');

    const { mediaId } = collectionItemSchema.parse(await req.json());
    const count = await prisma.collectionItem.count({ where: { collectionId: id } });
    await prisma.collectionItem.upsert({
      where: { collectionId_mediaId: { collectionId: id, mediaId } },
      create: { collectionId: id, mediaId, position: count },
      update: {},
    });
    await prisma.collection.update({ where: { id }, data: { updatedAt: new Date() } });
    return NextResponse.json({ ok: true });
  });
}

// DELETE /api/collections/:id — delete collection, or ?mediaId= to remove an item
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const collection = await prisma.collection.findUnique({ where: { id } });
    if (!collection) throw new ApiError(404, 'Collection not found.');
    if (collection.ownerId !== me.id && me.role !== 'ADMIN') throw new ApiError(403, 'Not allowed.');

    const mediaId = new URL(req.url).searchParams.get('mediaId');
    if (mediaId) {
      await prisma.collectionItem.deleteMany({ where: { collectionId: id, mediaId } });
      return NextResponse.json({ ok: true, removed: mediaId });
    }
    await prisma.collection.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
