import { getPopularTags } from '@/lib/data';
import { prisma } from '@/lib/prisma';
import { AdminTags } from '@/components/admin/admin-tags';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Tags' };

export default async function AdminTagsPage() {
  const tags = await prisma.tag.findMany({
    orderBy: { name: 'asc' },
    take: 300,
    include: { _count: { select: { media: true } } },
  });
  return <AdminTags initial={tags.map((t) => ({ id: t.id, name: t.name, slug: t.slug, count: t._count.media }))} />;
}
