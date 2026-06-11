import { prisma } from './prisma';
import type { Prisma } from '@prisma/client';

/** Standard public author projection. */
export const authorSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  role: true,
} as const;

/** Card-level media projection used in grids. */
export function mediaCardInclude(userId?: string) {
  return {
    author: { select: authorSelect },
    category: { select: { id: true, name: true, slug: true } },
    tags: { include: { tag: true } },
    _count: { select: { likes: true, comments: true, favorites: true } },
    ...(userId
      ? {
          likes: { where: { userId }, select: { id: true } },
          favorites: { where: { userId }, select: { id: true } },
        }
      : {}),
  } satisfies Prisma.MediaInclude;
}

export type SortKey = 'latest' | 'popular' | 'trending' | 'oldest';

export function mediaOrderBy(sort: SortKey): Prisma.MediaOrderByWithRelationInput[] {
  switch (sort) {
    case 'popular':
      return [{ likes: { _count: 'desc' } }, { createdAt: 'desc' }];
    case 'trending':
      return [{ viewCount: 'desc' }, { createdAt: 'desc' }];
    case 'oldest':
      return [{ createdAt: 'asc' }];
    case 'latest':
    default:
      return [{ createdAt: 'desc' }];
  }
}

/** Shapes a media record for the client, flattening like/favorite state. */
export function shapeMedia(m: any) {
  return {
    id: m.id,
    type: m.type,
    title: m.title,
    description: m.description,
    slug: m.slug,
    fileUrl: m.fileUrl,
    thumbnailUrl: m.thumbnailUrl,
    posterUrl: m.posterUrl,
    width: m.width,
    height: m.height,
    durationSec: m.durationSec,
    visibility: m.visibility,
    status: m.status,
    featured: m.featured,
    viewCount: m.viewCount,
    createdAt: m.createdAt,
    exif: {
      cameraMake: m.cameraMake,
      cameraModel: m.cameraModel,
      lens: m.lens,
      focalLength: m.focalLength,
      aperture: m.aperture,
      shutterSpeed: m.shutterSpeed,
      iso: m.iso,
      takenAt: m.takenAt,
    },
    author: m.author,
    category: m.category,
    tags: m.tags?.map((t: any) => t.tag) ?? [],
    counts: {
      likes: m._count?.likes ?? 0,
      comments: m._count?.comments ?? 0,
      favorites: m._count?.favorites ?? 0,
    },
    likedByMe: Array.isArray(m.likes) ? m.likes.length > 0 : false,
    favoritedByMe: Array.isArray(m.favorites) ? m.favorites.length > 0 : false,
  };
}

/** Resolves tag names into Tag ids, creating any that don't exist. */
export async function upsertTags(names: string[]): Promise<string[]> {
  const clean = Array.from(
    new Set(
      names
        .map((n) => n.trim().toLowerCase())
        .filter(Boolean)
        .map((n) => n.replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-')),
    ),
  );
  const ids: string[] = [];
  for (const name of clean) {
    const tag = await prisma.tag.upsert({
      where: { slug: name },
      create: { name, slug: name },
      update: {},
    });
    ids.push(tag.id);
  }
  return ids;
}
