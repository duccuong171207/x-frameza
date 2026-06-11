import Link from 'next/link';
import { getMediaFeed, getCategories } from '@/lib/data';
import { InfiniteMediaGrid } from '@/components/media/media-grid';
import { type SortKey } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Explore' };

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'latest', label: 'Latest' },
  { key: 'popular', label: 'Most liked' },
  { key: 'trending', label: 'Trending' },
  { key: 'oldest', label: 'Oldest' },
];

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; category?: string; tag?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const type = sp.type === 'PHOTO' || sp.type === 'VIDEO' ? sp.type : undefined;
  const sort = (sp.sort || 'latest') as SortKey;
  const category = sp.category;
  const tag = sp.tag;

  const [feed, categories] = await Promise.all([
    getMediaFeed({ type, category, tag, sort, take: 24 }),
    getCategories(),
  ]);

  const qs = new URLSearchParams();
  if (type) qs.set('type', type);
  if (category) qs.set('category', category);
  if (tag) qs.set('tag', tag);
  qs.set('sort', sort);

  function link(overrides: Record<string, string | undefined>) {
    const next = new URLSearchParams(qs.toString());
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined) next.delete(k);
      else next.set(k, v);
    }
    return `/explore?${next.toString()}`;
  }

  return (
    <div className="container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Explore</h1>
        <p className="mt-1 text-muted-foreground">
          Browse the full library{tag ? ` · #${tag}` : ''}{category ? ` · ${category}` : ''}.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 border-b pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <FilterPill href={link({ type: undefined })} active={!type}>All</FilterPill>
          <FilterPill href={link({ type: 'PHOTO' })} active={type === 'PHOTO'}>Photos</FilterPill>
          <FilterPill href={link({ type: 'VIDEO' })} active={type === 'VIDEO'}>Videos</FilterPill>
          <span className="mx-2 h-5 w-px bg-border" />
          {SORTS.map((s) => (
            <FilterPill key={s.key} href={link({ sort: s.key })} active={sort === s.key}>
              {s.label}
            </FilterPill>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterPill href={link({ category: undefined })} active={!category}>All categories</FilterPill>
          {categories.map((c) => (
            <FilterPill key={c.id} href={link({ category: c.slug })} active={category === c.slug}>
              {c.name}
            </FilterPill>
          ))}
        </div>
      </div>

      <InfiniteMediaGrid initialItems={feed.items} initialCursor={feed.nextCursor} query={qs.toString()} />
    </div>
  );
}

function FilterPill({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-accent'
      }`}
    >
      {children}
    </Link>
  );
}
