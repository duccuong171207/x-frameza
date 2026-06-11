'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Heart, Bookmark, Eye, MessageCircle, Camera, Aperture, Calendar, Plus, Trash2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';
import { formatNumber, timeAgo } from '@/lib/utils';
import { FollowButton } from '@/components/profile/follow-button';
import { useRouter } from 'next/navigation';

export function MediaSidebar({ media, collections }: { media: any; collections: { id: string; name: string }[] }) {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const router = useRouter();
  const me = session?.user as any;

  const [liked, setLiked] = React.useState(!!media.likedByMe);
  const [likeCount, setLikeCount] = React.useState(media.counts.likes);
  const [faved, setFaved] = React.useState(!!media.favoritedByMe);
  const [favCount, setFavCount] = React.useState(media.counts.favorites);

  const isOwnerOrAdmin = me && (me.id === media.author.id || me.role === 'ADMIN');

  function requireAuth(): boolean {
    if (status !== 'authenticated') {
      toast({ title: 'Sign in required', description: 'Log in to interact with content.', variant: 'error' });
      return false;
    }
    return true;
  }

  async function toggleLike() {
    if (!requireAuth()) return;
    setLiked((v) => !v);
    setLikeCount((c: number) => c + (liked ? -1 : 1));
    try {
      const res = await api.post<{ liked: boolean; count: number }>(`/api/media/${media.id}/like`);
      setLiked(res.liked); setLikeCount(res.count);
    } catch { setLiked((v) => !v); setLikeCount((c: number) => c + (liked ? 1 : -1)); }
  }

  async function toggleFav() {
    if (!requireAuth()) return;
    setFaved((v) => !v);
    setFavCount((c: number) => c + (faved ? -1 : 1));
    try {
      const res = await api.post<{ favorited: boolean; count: number }>(`/api/media/${media.id}/favorite`);
      setFaved(res.favorited); setFavCount(res.count);
    } catch { setFaved((v) => !v); setFavCount((c: number) => c + (faved ? 1 : -1)); }
  }

  async function addToCollection(id: string) {
    try {
      await api.post(`/api/collections/${id}/items`, { mediaId: media.id });
      toast({ title: 'Added to collection', variant: 'success' });
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    }
  }

  async function deleteMedia() {
    if (!confirm('Delete this media permanently?')) return;
    try {
      await api.del(`/api/media/${media.id}`);
      toast({ title: 'Deleted', variant: 'success' });
      router.push('/explore');
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    }
  }

  const exif = media.exif || {};
  const hasExif = exif.cameraModel || exif.aperture || exif.iso || exif.focalLength;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold leading-tight">{media.title}</h1>
        {media.description && <p className="mt-2 text-sm text-muted-foreground">{media.description}</p>}
      </div>

      {/* Author */}
      <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
        <Link href={`/u/${media.author.username}`} className="flex items-center gap-3 min-w-0">
          <Avatar>
            <AvatarImage src={media.author.avatarUrl || undefined} />
            <AvatarFallback>{media.author.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium">{media.author.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">@{media.author.username}</p>
          </div>
        </Link>
        {me?.id !== media.author.id && <FollowButton username={media.author.username} compact />}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button variant={liked ? 'default' : 'outline'} onClick={toggleLike} className="flex-1">
          <Heart className={liked ? 'fill-current' : ''} /> {formatNumber(likeCount)}
        </Button>
        <Button variant={faved ? 'default' : 'outline'} onClick={toggleFav} className="flex-1">
          <Bookmark className={faved ? 'fill-current' : ''} /> {formatNumber(favCount)}
        </Button>
        {status === 'authenticated' && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Add to collection"><Plus /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Add to collection</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {collections.length ? (
                collections.map((c) => (
                  <DropdownMenuItem key={c.id} onClick={() => addToCollection(c.id)}>{c.name}</DropdownMenuItem>
                ))
              ) : (
                <DropdownMenuItem asChild><Link href="/collections">Create a collection</Link></DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1"><Eye className="h-4 w-4" /> {formatNumber(media.viewCount)}</span>
        <span className="flex items-center gap-1"><MessageCircle className="h-4 w-4" /> {formatNumber(media.counts.comments)}</span>
        <span>{timeAgo(media.createdAt)}</span>
      </div>

      {/* Category + tags */}
      <div className="flex flex-wrap gap-2">
        {media.category && (
          <Link href={`/explore?category=${media.category.slug}`}>
            <Badge variant="secondary">{media.category.name}</Badge>
          </Link>
        )}
        {media.tags?.map((t: any) => (
          <Link key={t.id} href={`/explore?tag=${t.slug}`}>
            <Badge variant="outline">#{t.name}</Badge>
          </Link>
        ))}
      </div>

      {/* EXIF */}
      {hasExif && (
        <div className="rounded-lg border p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4" /> Capture details</h3>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {exif.cameraModel && <Detail label="Camera" value={`${exif.cameraMake || ''} ${exif.cameraModel}`.trim()} />}
            {exif.lens && <Detail label="Lens" value={exif.lens} />}
            {exif.focalLength && <Detail label="Focal length" value={exif.focalLength} />}
            {exif.aperture && <Detail label="Aperture" value={exif.aperture} />}
            {exif.shutterSpeed && <Detail label="Shutter" value={exif.shutterSpeed} />}
            {exif.iso && <Detail label="ISO" value={exif.iso} />}
          </dl>
        </div>
      )}

      {/* Owner / admin controls */}
      {isOwnerOrAdmin && (
        <div className="rounded-lg border border-dashed p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Manage</p>
          <Button variant="destructive" size="sm" onClick={deleteMedia} className="w-full">
            <Trash2 /> Delete media
          </Button>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
