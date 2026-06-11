import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { authorSelect } from '@/lib/queries';
import { commentSchema } from '@/lib/validators';
import { notify } from '@/lib/audit';
import { rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// GET /api/media/:id/comments — threaded
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await getSessionUser();
    const comments = await prisma.comment.findMany({
      where: { mediaId: id, parentId: null },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: authorSelect },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: authorSelect } },
        },
      },
    });

    const shape = (c: any) => ({
      id: c.id,
      body: c.body,
      author: c.author,
      createdAt: c.createdAt,
      canDelete: !!me && (me.id === c.authorId || me.role === 'ADMIN'),
      replies: (c.replies || []).map(shape),
    });

    return NextResponse.json({ comments: comments.map(shape) });
  });
}

// POST /api/media/:id/comments — create (USER/ADMIN)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const rl = rateLimit(`comment:${me.id}`, 20, 60_000);
    if (!rl.ok) return NextResponse.json({ error: 'You are commenting too fast.' }, { status: 429 });

    const raw = await req.json();
    const data = commentSchema.parse({ ...raw, mediaId: id });

    const media = await prisma.media.findUnique({ where: { id }, select: { id: true, authorId: true, title: true, slug: true } });
    if (!media) throw new ApiError(404, 'Media not found.');

    if (data.parentId) {
      const parent = await prisma.comment.findUnique({ where: { id: data.parentId } });
      if (!parent || parent.mediaId !== id) throw new ApiError(400, 'Invalid parent comment.');
    }

    const comment = await prisma.comment.create({
      data: {
        body: data.body,
        mediaId: id,
        authorId: me.id,
        parentId: data.parentId ?? null,
      },
      include: { author: { select: authorSelect } },
    });

    await notify({
      userId: media.authorId,
      actorId: me.id,
      type: 'COMMENT',
      message: `${me.name || me.username} commented on “${media.title}”`,
      link: `/media/${media.slug}`,
    });

    return NextResponse.json(
      {
        id: comment.id,
        body: comment.body,
        author: comment.author,
        createdAt: comment.createdAt,
        canDelete: true,
        replies: [],
      },
      { status: 201 },
    );
  });
}
