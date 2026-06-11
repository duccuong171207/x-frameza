import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireActiveUser, handle } from '@/lib/rbac';
import { mediaCardInclude, mediaOrderBy, shapeMedia, upsertTags, type SortKey } from '@/lib/queries';
import { mediaCreateSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/utils';
import { audit } from '@/lib/audit';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// GET /api/media?type=&category=&tag=&sort=&q=&cursor=&take=&author=
export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url);
    const me = await getSessionUser();
    const type = url.searchParams.get('type');
    const category = url.searchParams.get('category');
    const tag = url.searchParams.get('tag');
    const author = url.searchParams.get('author');
    const q = url.searchParams.get('q')?.trim();
    const sort = (url.searchParams.get('sort') || 'latest') as SortKey;
    const cursor = url.searchParams.get('cursor') || undefined;
    const take = Math.min(Number(url.searchParams.get('take')) || 24, 60);

    const where: any = {
      status: 'PUBLISHED',
      visibility: 'PUBLIC',
    };
    if (type === 'PHOTO' || type === 'VIDEO') where.type = type;
    if (category) where.category = { slug: category };
    if (author) where.author = { username: author };
    if (tag) where.tags = { some: { tag: { slug: tag } } };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { author: { username: { contains: q, mode: 'insensitive' } } },
        { author: { displayName: { contains: q, mode: 'insensitive' } } },
        { tags: { some: { tag: { name: { contains: q, mode: 'insensitive' } } } } },
      ];
    }

    const items = await prisma.media.findMany({
      where,
      include: mediaCardInclude(me?.id),
      orderBy: mediaOrderBy(sort),
      take: take + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = items.length > take;
    const page = hasMore ? items.slice(0, take) : items;

    return NextResponse.json({
      items: page.map(shapeMedia),
      nextCursor: hasMore ? page[page.length - 1].id : null,
    });
  });
}

// POST /api/media — create (USER/ADMIN)
export async function POST(req: Request) {
  return handle(async () => {
    const me = await requireActiveUser();
    const rl = rateLimit(`media:create:${me.id}`, 30, 60_000);
    if (!rl.ok) return NextResponse.json({ error: 'Too many uploads, slow down.' }, { status: 429 });

    const body = await req.json();
    const data = mediaCreateSchema.parse(body);
    const tagIds = data.tags?.length ? await upsertTags(data.tags) : [];

    const media = await prisma.media.create({
      data: {
        type: data.type,
        title: data.title,
        description: data.description ?? null,
        slug: uniqueSlug(data.title),
        fileUrl: data.fileUrl,
        thumbnailUrl: data.thumbnailUrl ?? null,
        posterUrl: data.posterUrl ?? null,
        width: data.width ?? null,
        height: data.height ?? null,
        durationSec: data.durationSec ?? null,
        sizeBytes: data.sizeBytes ?? 0,
        mimeType: data.mimeType ?? null,
        visibility: data.visibility ?? 'PUBLIC',
        categoryId: data.categoryId ?? null,
        authorId: me.id,
        tags: { create: tagIds.map((id) => ({ tagId: id })) },
      },
      include: mediaCardInclude(me.id),
    });

    await audit({
      actorId: me.id,
      action: 'media.create',
      entity: 'Media',
      entityId: media.id,
      ip: clientIp(req),
    });

    return NextResponse.json(shapeMedia(media), { status: 201 });
  });
}
