'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

export function ProfileSettingsForm({ user }: { user: any }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = React.useState({
    displayName: user.displayName || '',
    bio: user.bio || '',
    location: user.location || '',
    website: user.website || '',
    avatarUrl: user.avatarUrl || '',
    coverUrl: user.coverUrl || '',
  });
  const [saving, setSaving] = React.useState(false);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/api/profile', form);
      toast({ title: 'Profile updated', variant: 'success' });
      router.refresh();
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5 rounded-xl border p-6">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={form.avatarUrl || undefined} />
          <AvatarFallback>{form.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium">@{user.username}</p>
          <p className="text-sm text-muted-foreground">Your username can&apos;t be changed.</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dn">Display name</Label>
        <Input id="dn" value={form.displayName} onChange={(e) => set('displayName', e.target.value)} maxLength={80} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" value={form.bio} onChange={(e) => set('bio', e.target.value)} maxLength={500} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="loc">Location</Label>
          <Input id="loc" value={form.location} onChange={(e) => set('location', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="web">Website</Label>
          <Input id="web" value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="av">Avatar URL</Label>
          <Input id="av" value={form.avatarUrl} onChange={(e) => set('avatarUrl', e.target.value)} placeholder="https://" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cov">Cover URL</Label>
          <Input id="cov" value={form.coverUrl} onChange={(e) => set('coverUrl', e.target.value)} placeholder="https://" />
        </div>
      </div>

      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
      </Button>
    </form>
  );
}
