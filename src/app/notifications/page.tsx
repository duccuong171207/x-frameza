'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bell, Heart, MessageCircle, UserPlus, Bookmark, CheckCheck, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { timeAgo } from '@/lib/utils';

const ICONS: Record<string, React.ReactNode> = {
  LIKE: <Heart className="h-4 w-4 text-red-500" />,
  COMMENT: <MessageCircle className="h-4 w-4 text-blue-500" />,
  FOLLOW: <UserPlus className="h-4 w-4 text-green-500" />,
  FAVORITE: <Bookmark className="h-4 w-4 text-amber-500" />,
  SYSTEM: <Bell className="h-4 w-4" />,
};

export default function NotificationsPage() {
  const [items, setItems] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const res = await api.get<{ notifications: any[] }>('/api/notifications');
      setItems(res.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  async function markAll() {
    await api.post('/api/notifications');
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  return (
    <div className="container max-w-2xl py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-3xl font-bold"><Bell className="h-7 w-7" /> Notifications</h1>
        {items.some((n) => !n.read) && (
          <Button variant="outline" size="sm" onClick={markAll}><CheckCheck className="h-4 w-4" /> Mark all read</Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : items.length ? (
        <div className="space-y-2">
          {items.map((n) => (
            <div key={n.id} className={`flex items-center gap-3 rounded-lg border p-3 ${!n.read ? 'bg-primary/5 border-primary/20' : ''}`}>
              {n.actor ? (
                <Link href={`/u/${n.actor.username}`}>
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={n.actor.avatarUrl || undefined} />
                    <AvatarFallback>{n.actor.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                </Link>
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">{ICONS[n.type]}</div>
              )}
              <div className="flex-1">
                <p className="text-sm">{n.message}</p>
                <p className="text-xs text-muted-foreground">{timeAgo(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                {ICONS[n.type]}
                {n.link && <Link href={n.link} className="text-xs text-primary hover:underline">View</Link>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed py-20 text-center">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-muted-foreground">No notifications yet.</p>
        </div>
      )}
    </div>
  );
}
