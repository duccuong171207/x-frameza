import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getMediaFeed } from '@/lib/data';
import { MediaGrid } from '@/components/media/media-grid';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { HeroSearch } from '@/components/home/hero-search';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search' };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q?.trim();

  if (!query) {
    return (
      <div className="container py-16">
        <div className="mx-auto max-w-xl text-center">
          <h1 className="text-3xl font-bold">Search X Frameza</h1>
          <p className="mt-2 text-muted-foreground">Find photos, videos, creators, and tags.</p>
          <div className="mt-6"><HeroSearch /></div>
        </div>
      </div>
    );
  }

  const [feed, users] = await Promise.all([
    getMediaFeed({ q: query, take: 24 }),
    prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { username: { contains: query, mode: 'insensitive' } },
          { displayName: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 8,
      select: { username: true, displayName: true, avatarUrl: true, bio: true, _count: { select: { photos: true } } },
    }),
  ]);

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold">
        Results for <span className="text-primary">“{query}”</span>
      </h1>

      {users.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">Creators</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {users.map((u) => (
              <Link key={u.username} href={`/u/${u.username}`} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-accent">
                <Avatar>
                  <AvatarImage src={u.avatarUrl || undefined} />
                  <AvatarFallback>{u.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{u.displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">@{u.username} · {u._count.photos} uploads</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Media</h2>
        <MediaGrid items={feed.items} />
      </section>
    </div>
  );
}
