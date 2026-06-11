import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { notify } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// POST /api/media/:id/like — toggle like
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const media = await prisma.media.findUnique({ where: { id }, select: { id: true, authorId: true, title: true, slug: true } });
    if (!media) throw new ApiError(404, 'Media not found.');

    const existing = await prisma.like.findUnique({
      where: { userId_mediaId: { userId: me.id, mediaId: id } },
    });

    let liked: boolean;
    if (existing) {
      await prisma.like.delete({ where: { id: existing.id } });
      liked = false;
    } else {
      await prisma.like.create({ data: { userId: me.id, mediaId: id } });
      liked = true;
      await notify({
        userId: media.authorId,
        actorId: me.id,
        type: 'LIKE',
        message: `${me.name || me.username} liked “${media.title}”`,
        link: `/media/${media.slug}`,
      });
    }

    const count = await prisma.like.count({ where: { mediaId: id } });
    return NextResponse.json({ liked, count });
  });
}
