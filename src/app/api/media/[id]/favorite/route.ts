import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { notify } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// POST /api/media/:id/favorite — toggle favorite
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const media = await prisma.media.findUnique({ where: { id }, select: { id: true, authorId: true, title: true, slug: true } });
    if (!media) throw new ApiError(404, 'Media not found.');

    const existing = await prisma.favorite.findUnique({
      where: { userId_mediaId: { userId: me.id, mediaId: id } },
    });

    let favorited: boolean;
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      favorited = false;
    } else {
      await prisma.favorite.create({ data: { userId: me.id, mediaId: id } });
      favorited = true;
      await notify({
        userId: media.authorId,
        actorId: me.id,
        type: 'FAVORITE',
        message: `${me.name || me.username} favorited “${media.title}”`,
        link: `/media/${media.slug}`,
      });
    }

    const count = await prisma.favorite.count({ where: { mediaId: id } });
    return NextResponse.json({ favorited, count });
  });
}
