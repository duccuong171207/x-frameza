'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, Loader2, Star, EyeOff, Eye, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

export function AdminMedia() {
  const { toast } = useToast();
  const [media, setMedia] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState('');
  const [type, setType] = React.useState('');

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (type) params.set('type', type);
      const res = await api.get<{ media: any[] }>(`/api/admin/media?${params}`);
      setMedia(res.media);
    } finally {
      setLoading(false);
    }
  }, [q, type]);

  React.useEffect(() => { load(); }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  async function patch(id: string, body: any, msg: string) {
    try {
      await api.patch(`/api/admin/media/${id}`, body);
      toast({ title: msg, variant: 'success' });
      load();
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
  }

  async function remove(id: string) {
    if (!confirm('Delete this media permanently?')) return;
    try {
      await api.del(`/api/admin/media/${id}`);
      toast({ title: 'Deleted', variant: 'success' });
      load();
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Media moderation</h1>
        <p className="text-muted-foreground">Feature, hide, or remove uploads.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title…" className="pl-9" />
        </form>
        <select value={type} onChange={(e) => setType(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">All types</option>
          <option value="PHOTO">Photos</option>
          <option value="VIDEO">Videos</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3 font-medium">Media</th>
              <th className="hidden p-3 font-medium sm:table-cell">Author</th>
              <th className="p-3 font-medium">Status</th>
              <th className="hidden p-3 font-medium md:table-cell">Stats</th>
              <th className="p-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /></td></tr>
            ) : media.length ? media.map((m) => (
              <tr key={m.id} className="border-t">
                <td className="p-3">
                  <Link href={`/media/${m.slug}`} className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                      {m.thumbnailUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={m.thumbnailUrl} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.title}</p>
                      <p className="text-xs text-muted-foreground">{m.type}{m.featured ? ' · ★ Featured' : ''}</p>
                    </div>
                  </Link>
                </td>
                <td className="hidden p-3 text-muted-foreground sm:table-cell">@{m.author.username}</td>
                <td className="p-3">
                  <Badge variant={m.status === 'PUBLISHED' ? 'outline' : m.status === 'REMOVED' ? 'destructive' : 'secondary'}>{m.status}</Badge>
                </td>
                <td className="hidden p-3 text-muted-foreground md:table-cell">{m._count.likes} likes · {m._count.comments} comments</td>
                <td className="p-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => patch(m.id, { featured: !m.featured }, m.featured ? 'Unfeatured' : 'Featured')}>
                        <Star className="h-4 w-4" /> {m.featured ? 'Unfeature' : 'Feature'}
                      </DropdownMenuItem>
                      {m.status === 'PUBLISHED' ? (
                        <DropdownMenuItem onClick={() => patch(m.id, { status: 'REMOVED' }, 'Hidden')}><EyeOff className="h-4 w-4" /> Hide (remove)</DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => patch(m.id, { status: 'PUBLISHED' }, 'Published')}><Eye className="h-4 w-4" /> Publish</DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => remove(m.id)} className="text-destructive"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            )) : (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No media found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
