'use client';

import * as React from 'react';
import { Plus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

export function AdminCategories({ initial }: { initial: any[] }) {
  const { toast } = useToast();
  const [categories, setCategories] = React.useState(initial);
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function refresh() {
    const res = await api.get<{ categories: any[] }>('/api/categories');
    setCategories(res.categories);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await api.post('/api/admin/categories', { name: name.trim(), description: description.trim() || null });
      toast({ title: 'Category created', variant: 'success' });
      setName(''); setDescription('');
      refresh();
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    if (!confirm('Delete this category? Media will be uncategorized.')) return;
    try {
      await api.del(`/api/admin/categories/${id}`);
      toast({ title: 'Deleted', variant: 'success' });
      refresh();
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Categories</h1>
        <p className="text-muted-foreground">Organize content into browsable categories.</p>
      </div>

      <form onSubmit={create} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <div className="space-y-1"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Landscape" /></div>
        <div className="space-y-1"><Label>Description</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" /></div>
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add</Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id} className="flex items-start justify-between rounded-lg border p-4">
            <div className="min-w-0">
              <p className="font-medium">{c.name}</p>
              <p className="text-xs text-muted-foreground">{c.count} items · /{c.slug}</p>
              {c.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>}
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(c.id)} className="text-destructive shrink-0"><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}
