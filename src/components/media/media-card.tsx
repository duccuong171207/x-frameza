'use client';

import * as React from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Play, Bookmark } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, formatNumber, formatDuration } from '@/lib/utils';
import { useSession } from 'next-auth/react';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

export interface MediaCardData {
  id: string;
  type: 'PHOTO' | 'VIDEO';
  title: string;
  slug: string;
  thumbnailUrl?: string | null;
  fileUrl: string;
  width?: number | null;
  height?: number | null;
  durationSec?: number | null;
  author: { username: string; displayName: string; avatarUrl?: string | null };
  counts: { likes: number; comments: number; favorites: number };
  likedByMe?: boolean;
  favoritedByMe?: boolean;
}

export function MediaCard({ media }: { media: MediaCardData }) {
  const { status } = useSession();
  const { toast } = useToast();
  const [liked, setLiked] = React.useState(!!media.likedByMe);
  const [likeCount, setLikeCount] = React.useState(media.counts.likes);
  const [busy, setBusy] = React.useState(false);

  const thumb = media.thumbnailUrl || media.fileUrl;
  const ratio = media.width && media.height ? media.height / media.width : 0.66;

  async function toggleLike(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (status !== 'authenticated') {
      toast({ title: 'Sign in required', description: 'Log in to like content.', variant: 'error' });
      return;
    }
    if (busy) return;
    setBusy(true);
    // Optimistic update.
    setLiked((v) => !v);
    setLikeCount((c) => c + (liked ? -1 : 1));
    try {
      const res = await api.post<{ liked: boolean; count: number }>(`/api/media/${media.id}/like`);
      setLiked(res.liked);
      setLikeCount(res.count);
    } catch {
      // Roll back.
      setLiked((v) => !v);
      setLikeCount((c) => c + (liked ? 1 : -1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Link href={`/media/${media.slug}`} className="group block overflow-hidden rounded-xl bg-muted">
      <div className="relative w-full" style={{ paddingBottom: `${Math.min(Math.max(ratio, 0.5), 1.6) * 100}%` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumb}
          alt={media.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {media.type === 'VIDEO' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/50 backdrop-blur transition group-hover:scale-110">
              <Play className="h-6 w-6 text-white fill-white" />
            </div>
            {media.durationSec ? (
              <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">
                {formatDuration(media.durationSec)}
              </span>
            ) : null}
          </div>
        )}

        {/* Hover overlay with meta */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3 opacity-0 transition-opacity group-hover:opacity-100">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-7 w-7 ring-1 ring-white/30">
              <AvatarImage src={media.author.avatarUrl || undefined} />
              <AvatarFallback>{media.author.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{media.title}</p>
              <p className="truncate text-xs text-white/70">@{media.author.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-white">
            <button
              onClick={toggleLike}
              className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-1 text-xs hover:bg-black/60"
              aria-label="Like"
            >
              <Heart className={cn('h-4 w-4', liked && 'fill-red-500 text-red-500')} />
              {formatNumber(likeCount)}
            </button>
            <span className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-1 text-xs">
              <MessageCircle className="h-4 w-4" />
              {formatNumber(media.counts.comments)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
