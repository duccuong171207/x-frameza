'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';
import { timeAgo } from '@/lib/utils';

export function AdminComments() {
  const { toast } = useToast();
  const [comments, setComments] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState('');

  const load = React.useCallback(async (query = '') => {
    setLoading(true);
    try {
      const res = await api.get<{ comments: any[] }>(`/api/admin/comments?q=${encodeURIComponent(query)}`);
      setComments(res.comments);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  async function remove(id: string) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.del(`/api/admin/comments/${id}`);
      toast({ title: 'Comment deleted', variant: 'success' });
      load(q);
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Comments</h1>
        <p className="text-muted-foreground">Moderate community discussion.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); load(q); }} className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search comments…" className="pl-9" />
      </form>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : comments.length ? (
        <div className="space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-4 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="text-sm">{c.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  @{c.author.username} on{' '}
                  <Link href={`/media/${c.media.slug}`} className="text-primary hover:underline">{c.media.title}</Link>
                  {' · '}{timeAgo(c.createdAt)}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => remove(c.id)} className="text-destructive shrink-0">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-muted-foreground">No comments found.</p>
      )}
    </div>
  );
}
