import 'server-only';
import { prisma } from './prisma';
import { getSessionUser } from './rbac';
import { mediaCardInclude, mediaOrderBy, shapeMedia, type SortKey } from './queries';

/** Public media feed for server components. */
export async function getMediaFeed(opts: {
  type?: 'PHOTO' | 'VIDEO';
  category?: string;
  tag?: string;
  author?: string;
  q?: string;
  sort?: SortKey;
  take?: number;
  cursor?: string;
} = {}) {
  const me = await getSessionUser();
  const where: any = { status: 'PUBLISHED', visibility: 'PUBLIC' };
  if (opts.type) where.type = opts.type;
  if (opts.category) where.category = { slug: opts.category };
  if (opts.author) where.author = { username: opts.author };
  if (opts.tag) where.tags = { some: { tag: { slug: opts.tag } } };
  if (opts.q) {
    where.OR = [
      { title: { contains: opts.q, mode: 'insensitive' } },
      { description: { contains: opts.q, mode: 'insensitive' } },
      { author: { username: { contains: opts.q, mode: 'insensitive' } } },
      { author: { displayName: { contains: opts.q, mode: 'insensitive' } } },
      { tags: { some: { tag: { name: { contains: opts.q, mode: 'insensitive' } } } } },
    ];
  }
  const take = Math.min(opts.take || 24, 60);
  const items = await prisma.media.findMany({
    where,
    include: mediaCardInclude(me?.id),
    orderBy: mediaOrderBy(opts.sort || 'latest'),
    take: take + 1,
    ...(opts.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
  });
  const hasMore = items.length > take;
  const page = hasMore ? items.slice(0, take) : items;
  return { items: page.map(shapeMedia), nextCursor: hasMore ? page[page.length - 1].id : null };
}

export async function getFeatured(take = 8) {
  const me = await getSessionUser();
  const items = await prisma.media.findMany({
    where: { status: 'PUBLISHED', visibility: 'PUBLIC', featured: true },
    include: mediaCardInclude(me?.id),
    orderBy: { createdAt: 'desc' },
    take,
  });
  return items.map(shapeMedia);
}

export async function getTrending(take = 8) {
  const me = await getSessionUser();
  const items = await prisma.media.findMany({
    where: { status: 'PUBLISHED', visibility: 'PUBLIC' },
    include: mediaCardInclude(me?.id),
    orderBy: [{ viewCount: 'desc' }],
    take,
  });
  return items.map(shapeMedia);
}

export async function getMediaBySlug(slug: string) {
  const me = await getSessionUser();
  const media = await prisma.media.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: mediaCardInclude(me?.id),
  });
  if (!media) return null;
  const isOwner = me?.id === media.authorId;
  const isAdmin = me?.role === 'ADMIN';
  if ((media.visibility === 'PRIVATE' || media.status !== 'PUBLISHED') && !isOwner && !isAdmin) {
    return null;
  }
  return shapeMedia(media);
}

export async function getCategories() {
  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { media: true } } },
  });
  return categories.map((c) => ({
    id: c.id, name: c.name, slug: c.slug, description: c.description,
    coverUrl: c.coverUrl, count: c._count.media,
  }));
}

export async function getPopularTags(take = 20) {
  const tags = await prisma.tag.findMany({
    orderBy: { media: { _count: 'desc' } },
    take,
    include: { _count: { select: { media: true } } },
  });
  return tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug, count: t._count.media }));
}

export async function getProfile(username: string) {
  const me = await getSessionUser();
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true, username: true, displayName: true, bio: true, avatarUrl: true,
      coverUrl: true, location: true, website: true, role: true, createdAt: true,
      _count: { select: { photos: true, followers: true, following: true } },
    },
  });
  if (!user) return null;

  const [media, isFollowing] = await Promise.all([
    prisma.media.findMany({
      where: { authorId: user.id, status: 'PUBLISHED', visibility: 'PUBLIC' },
      include: mediaCardInclude(me?.id),
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
    me
      ? prisma.follow.findUnique({
          where: { followerId_followingId: { followerId: me.id, followingId: user.id } },
        })
      : null,
  ]);

  const photoCount = await prisma.media.count({ where: { authorId: user.id, type: 'PHOTO', status: 'PUBLISHED' } });
  const videoCount = await prisma.media.count({ where: { authorId: user.id, type: 'VIDEO', status: 'PUBLISHED' } });

  return {
    ...user,
    counts: {
      uploads: user._count.photos,
      photos: photoCount,
      videos: videoCount,
      followers: user._count.followers,
      following: user._count.following,
    },
    isFollowing: !!isFollowing,
    isSelf: me?.id === user.id,
    media: media.map(shapeMedia),
  };
}

export async function getSiteSettings() {
  const rows = await prisma.siteSetting.findMany();
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value;
  return settings;
}

export async function getUserCollections(username?: string) {
  const me = await getSessionUser();
  const where: any = {};
  if (username) where.owner = { username };
  if (!me) where.isPublic = true;
  else where.OR = [{ isPublic: true }, { ownerId: me.id }];

  const collections = await prisma.collection.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      owner: { select: { username: true, displayName: true, avatarUrl: true } },
      _count: { select: { items: true } },
      items: { take: 1, orderBy: { position: 'asc' }, include: { media: { select: { thumbnailUrl: true } } } },
    },
  });
  return collections.map((c) => ({
    id: c.id, name: c.name, slug: c.slug, description: c.description, isPublic: c.isPublic,
    coverUrl: c.coverUrl || c.items[0]?.media.thumbnailUrl || null,
    owner: c.owner, itemCount: c._count.items,
  }));
}

export async function getMyCollectionsLite() {
  const me = await getSessionUser();
  if (!me) return [];
  return prisma.collection.findMany({
    where: { ownerId: me.id },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, name: true },
  });
}
