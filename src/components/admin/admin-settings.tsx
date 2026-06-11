'use client';

import * as React from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

const FIELDS: { key: string; label: string; type?: 'text' | 'textarea' | 'bool'; hint?: string }[] = [
  { key: 'siteName', label: 'Site name' },
  { key: 'tagline', label: 'Tagline' },
  { key: 'heroHeading', label: 'Homepage hero heading' },
  { key: 'heroSubheading', label: 'Homepage hero subheading', type: 'textarea' },
  { key: 'maxUploadMb', label: 'Max upload size (MB)' },
  { key: 'allowComments', label: 'Allow comments', type: 'bool' },
  { key: 'allowUploads', label: 'Allow uploads', type: 'bool' },
  { key: 'registrationEnabled', label: 'Public registration (disabled by design)', type: 'bool', hint: 'X Frameza is invite-only; leaving this off is recommended.' },
];

export function AdminSettings({ initial }: { initial: Record<string, string> }) {
  const { toast } = useToast();
  const [values, setValues] = React.useState<Record<string, string>>(initial);
  const [saving, setSaving] = React.useState(false);

  function set(k: string, v: string) { setValues((s) => ({ ...s, [k]: v })); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/admin/settings', values);
      toast({ title: 'Settings saved', variant: 'success' });
    } catch (e: any) { toast({ title: 'Failed', description: e.message, variant: 'error' }); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Site settings</h1>
        <p className="text-muted-foreground">Configure global platform behavior.</p>
      </div>

      <form onSubmit={save} className="space-y-4 rounded-xl border p-6">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={f.key}>{f.label}</Label>
            {f.type === 'textarea' ? (
              <Textarea id={f.key} value={values[f.key] || ''} onChange={(e) => set(f.key, e.target.value)} />
            ) : f.type === 'bool' ? (
              <select
                id={f.key}
                value={values[f.key] || 'false'}
                onChange={(e) => set(f.key, e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            ) : (
              <Input id={f.key} value={values[f.key] || ''} onChange={(e) => set(f.key, e.target.value)} />
            )}
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        ))}
        <Button type="submit" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings</Button>
      </form>
    </div>
  );
}
