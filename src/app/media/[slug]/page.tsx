import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getMediaBySlug, getMyCollectionsLite } from '@/lib/data';
import { MediaViewer } from '@/components/media/media-viewer';
import { MediaSidebar } from '@/components/media/media-sidebar';
import { CommentSection } from '@/components/media/comment-section';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const media = await getMediaBySlug(slug);
  if (!media) return { title: 'Not found' };
  return {
    title: media.title,
    description: media.description || `${media.type === 'VIDEO' ? 'Video' : 'Photo'} by ${media.author.displayName}`,
    openGraph: {
      title: media.title,
      description: media.description || undefined,
      images: media.thumbnailUrl ? [media.thumbnailUrl] : undefined,
      type: media.type === 'VIDEO' ? 'video.other' : 'article',
    },
  };
}

export default async function MediaDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [media, collections] = await Promise.all([getMediaBySlug(slug), getMyCollectionsLite()]);
  if (!media) notFound();

  // Structured data for SEO.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': media.type === 'VIDEO' ? 'VideoObject' : 'ImageObject',
    name: media.title,
    description: media.description || undefined,
    contentUrl: media.fileUrl,
    thumbnailUrl: media.thumbnailUrl || undefined,
    uploadDate: media.createdAt,
    author: { '@type': 'Person', name: media.author.displayName },
  };

  return (
    <div className="container py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <MediaViewer media={media} />
          <div className="lg:hidden">
            <MediaSidebar media={media} collections={collections} />
          </div>
          <CommentSection mediaId={media.id} />
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-20">
            <MediaSidebar media={media} collections={collections} />
          </div>
        </aside>
      </div>
    </div>
  );
}
