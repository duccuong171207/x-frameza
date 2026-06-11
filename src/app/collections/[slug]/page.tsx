import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import { mediaCardInclude, shapeMedia } from '@/lib/queries';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MediaGrid } from '@/components/media/media-grid';

export const dynamic = 'force-dynamic';

export default async function CollectionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const me = await getSessionUser();
  const collection = await prisma.collection.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      owner: { select: { username: true, displayName: true, avatarUrl: true } },
      items: { orderBy: { position: 'asc' }, include: { media: { include: mediaCardInclude(me?.id) } } },
    },
  });

  if (!collection) notFound();
  if (!collection.isPublic && collection.ownerId !== me?.id && me?.role !== 'ADMIN') notFound();

  const items = collection.items.map((i) => shapeMedia(i.media));

  return (
    <div className="container py-8">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold">{collection.name}</h1>
          {!collection.isPublic && <Badge variant="secondary">Private</Badge>}
        </div>
        {collection.description && <p className="mt-2 max-w-2xl text-muted-foreground">{collection.description}</p>}
        <Link href={`/u/${collection.owner.username}`} className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <Avatar className="h-6 w-6">
            <AvatarImage src={collection.owner.avatarUrl || undefined} />
            <AvatarFallback>{collection.owner.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          Curated by {collection.owner.displayName} · {items.length} items
        </Link>
      </div>

      <MediaGrid items={items} />
    </div>
  );
}
