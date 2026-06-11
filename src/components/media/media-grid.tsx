'use client';

import * as React from 'react';
import { MediaCard, type MediaCardData } from './media-card';
import { Loader2 } from 'lucide-react';

/** Static masonry grid for a fixed set of items (server-rendered sections). */
export function MediaGrid({ items }: { items: MediaCardData[] }) {
  if (!items.length) {
    return <p className="py-16 text-center text-muted-foreground">No media yet.</p>;
  }
  return (
    <div className="masonry">
      {items.map((m) => (
        <MediaCard key={m.id} media={m} />
      ))}
    </div>
  );
}

/** Infinite-scrolling grid that pages through /api/media with a cursor. */
export function InfiniteMediaGrid({
  initialItems,
  initialCursor,
  query,
}: {
  initialItems: MediaCardData[];
  initialCursor: string | null;
  query: string; // e.g. "type=PHOTO&sort=latest"
}) {
  const [items, setItems] = React.useState(initialItems);
  const [cursor, setCursor] = React.useState(initialCursor);
  const [loading, setLoading] = React.useState(false);
  const sentinel = React.useRef<HTMLDivElement>(null);

  // Reset when the query changes (filters/sort).
  React.useEffect(() => {
    setItems(initialItems);
    setCursor(initialCursor);
  }, [initialItems, initialCursor]);

  const loadMore = React.useCallback(async () => {
    if (loading || !cursor) return;
    setLoading(true);
    try {
      const url = `/api/media?${query}&cursor=${cursor}`;
      const res = await fetch(url);
      const data = await res.json();
      setItems((prev) => [...prev, ...(data.items || [])]);
      setCursor(data.nextCursor);
    } catch {
      /* swallow — sentinel stays, user can retry by scrolling */
    } finally {
      setLoading(false);
    }
  }, [cursor, loading, query]);

  React.useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: '600px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <div>
      {items.length ? (
        <div className="masonry">
          {items.map((m) => (
            <MediaCard key={m.id} media={m} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-muted-foreground">No media found.</p>
      )}

      <div ref={sentinel} className="flex justify-center py-8">
        {loading && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
        {!cursor && items.length > 0 && (
          <p className="text-sm text-muted-foreground">You&apos;ve reached the end.</p>
        )}
      </div>
    </div>
  );
}
