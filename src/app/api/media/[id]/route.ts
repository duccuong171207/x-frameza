import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { mediaCardInclude, shapeMedia, upsertTags } from '@/lib/queries';
import { mediaUpdateSchema } from '@/lib/validators';
import { storage } from '@/lib/storage';
import { audit } from '@/lib/audit';
import { clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// GET /api/media/:id — by id or slug; increments view count.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await getSessionUser();
    const media = await prisma.media.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: mediaCardInclude(me?.id),
    });
    if (!media) throw new ApiError(404, 'Media not found.');

    const isOwner = me?.id === media.authorId;
    const isAdmin = me?.role === 'ADMIN';
    if ((media.visibility === 'PRIVATE' || media.status !== 'PUBLISHED') && !isOwner && !isAdmin) {
      throw new ApiError(404, 'Media not found.');
    }

    // Fire-and-forget view increment (don't block the response).
    prisma.media.update({ where: { id: media.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});

    return NextResponse.json(shapeMedia(media));
  });
}

// PATCH /api/media/:id — owner or admin
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) throw new ApiError(404, 'Media not found.');
    if (media.authorId !== me.id && me.role !== 'ADMIN') throw new ApiError(403, 'Not allowed.');

    const data = mediaUpdateSchema.parse(await req.json());
    const updates: any = {};
    if (data.title !== undefined) updates.title = data.title;
    if (data.description !== undefined) updates.description = data.description;
    if (data.categoryId !== undefined) updates.categoryId = data.categoryId;
    if (data.visibility !== undefined) updates.visibility = data.visibility;

    if (data.tags) {
      const tagIds = await upsertTags(data.tags);
      await prisma.mediaTag.deleteMany({ where: { mediaId: id } });
      updates.tags = { create: tagIds.map((tid) => ({ tagId: tid })) };
    }

    const updated = await prisma.media.update({
      where: { id },
      data: updates,
      include: mediaCardInclude(me.id),
    });
    await audit({ actorId: me.id, action: 'media.update', entity: 'Media', entityId: id, ip: clientIp(req) });
    return NextResponse.json(shapeMedia(updated));
  });
}

// DELETE /api/media/:id — owner or admin
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) throw new ApiError(404, 'Media not found.');
    if (media.authorId !== me.id && me.role !== 'ADMIN') throw new ApiError(403, 'Not allowed.');

    // Best-effort cleanup of locally-stored files.
    if (media.fileUrl?.startsWith('/uploads/')) {
      storage.delete(media.fileUrl.replace('/uploads/', '')).catch(() => {});
    }
    if (media.thumbnailUrl?.startsWith('/uploads/')) {
      storage.delete(media.thumbnailUrl.replace('/uploads/', '')).catch(() => {});
    }

    await prisma.media.delete({ where: { id } });
    await audit({ actorId: me.id, action: 'media.delete', entity: 'Media', entityId: id, ip: clientIp(req) });
    return NextResponse.json({ ok: true });
  });
}
