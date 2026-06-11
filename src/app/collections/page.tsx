import Link from 'next/link';
import { Images } from 'lucide-react';
import { getUserCollections } from '@/lib/data';
import { getSessionUser } from '@/lib/rbac';
import { CollectionCreator } from '@/components/collections/collection-creator';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Collections' };

export default async function CollectionsPage() {
  const [collections, me] = await Promise.all([getUserCollections(), getSessionUser()]);

  return (
    <div className="container py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Collections</h1>
          <p className="mt-1 text-muted-foreground">Curated sets of photos and videos.</p>
        </div>
        {me && <CollectionCreator />}
      </div>

      {collections.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group overflow-hidden rounded-xl border bg-card transition hover:shadow-lg">
              <div className="relative aspect-[4/3] bg-muted">
                {c.coverUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={c.coverUrl} alt={c.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                ) : (
                  <div className="flex h-full items-center justify-center"><Images className="h-10 w-10 text-muted-foreground" /></div>
                )}
                <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">{c.itemCount} items</span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold">{c.name}</h3>
                {c.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>}
                <p className="mt-2 text-xs text-muted-foreground">by {c.owner.displayName}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed py-20 text-center">
          <Images className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-muted-foreground">No collections yet.</p>
        </div>
      )}
    </div>
  );
}
