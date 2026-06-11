'use client';

import * as React from 'react';
import { Plus, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

export function AdminTags({ initial }: { initial: any[] }) {
  const { toast } = useToast();
  const [tags, setTags] = React.useState(initial);
  const [name, setName] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function refresh() {
    const res = await api.get<{ tags: any[] }>('/api/tags');
    setTags(res.tags);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await api.post('/api/admin/tags', { name: name.trim() });
      toast({ title: 'Tag created', variant: 'success' });
      setName('');
      refresh();
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    try {
      await api.del(`/api/admin/tags/${id}`);
      setTags((prev) => prev.filter((t) => t.id !== id));
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Tags</h1>
        <p className="text-muted-foreground">Manage discoverable tags.</p>
      </div>

      <form onSubmit={create} className="flex max-w-sm gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New tag name" />
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}</Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <Badge key={t.id} variant="secondary" className="gap-1.5 py-1.5 pl-3 pr-1.5">
            #{t.name} <span className="text-muted-foreground">{t.count}</span>
            <button onClick={() => remove(t.id)} className="rounded-full p-0.5 hover:bg-destructive/20 hover:text-destructive">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>
    </div>
  );
}
