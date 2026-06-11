'use client';

import * as React from 'react';
import {
  Plus, Search, MoreVertical, Loader2, Shield, ShieldOff, KeyRound, Trash2, UserCog,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

interface AdminUser {
  id: string; email: string; username: string; displayName: string;
  role: 'USER' | 'ADMIN'; status: 'ACTIVE' | 'SUSPENDED'; avatarUrl?: string | null;
  createdAt: string; _count: { photos: number; comments: number };
}

export function AdminUsers() {
  const { toast } = useToast();
  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState('');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [resetUser, setResetUser] = React.useState<AdminUser | null>(null);

  const load = React.useCallback(async (query = '') => {
    setLoading(true);
    try {
      const res = await api.get<{ users: AdminUser[] }>(`/api/admin/users?q=${encodeURIComponent(query)}`);
      setUsers(res.users);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  async function update(id: string, body: any, msg: string) {
    try {
      await api.patch(`/api/admin/users/${id}`, body);
      toast({ title: msg, variant: 'success' });
      load(q);
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    }
  }

  async function remove(u: AdminUser) {
    if (!confirm(`Delete ${u.displayName}? This removes all their content.`)) return;
    try {
      await api.del(`/api/admin/users/${u.id}`);
      toast({ title: 'User deleted', variant: 'success' });
      load(q);
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-muted-foreground">Create and manage accounts. Public registration is disabled.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> Create user</Button></DialogTrigger>
          <CreateUserDialog onCreated={() => { setCreateOpen(false); load(q); }} />
        </Dialog>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); load(q); }} className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…" className="pl-9" />
      </form>

      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3 font-medium">User</th>
              <th className="p-3 font-medium">Role</th>
              <th className="p-3 font-medium">Status</th>
              <th className="hidden p-3 font-medium sm:table-cell">Content</th>
              <th className="p-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /></td></tr>
            ) : users.length ? (
              users.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={u.avatarUrl || undefined} />
                        <AvatarFallback>{u.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{u.displayName}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3"><Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>{u.role}</Badge></td>
                  <td className="p-3">
                    <Badge variant={u.status === 'ACTIVE' ? 'outline' : 'destructive'}>{u.status}</Badge>
                  </td>
                  <td className="hidden p-3 text-muted-foreground sm:table-cell">{u._count.photos} media · {u._count.comments} comments</td>
                  <td className="p-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {u.role === 'USER' ? (
                          <DropdownMenuItem onClick={() => update(u.id, { role: 'ADMIN' }, 'Promoted to admin')}><Shield className="h-4 w-4" /> Promote to admin</DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => update(u.id, { role: 'USER' }, 'Demoted to user')}><UserCog className="h-4 w-4" /> Demote to user</DropdownMenuItem>
                        )}
                        {u.status === 'ACTIVE' ? (
                          <DropdownMenuItem onClick={() => update(u.id, { status: 'SUSPENDED' }, 'User suspended')}><ShieldOff className="h-4 w-4" /> Suspend</DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => update(u.id, { status: 'ACTIVE' }, 'User reactivated')}><Shield className="h-4 w-4" /> Reactivate</DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setResetUser(u)}><KeyRound className="h-4 w-4" /> Reset password</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => remove(u)} className="text-destructive"><Trash2 className="h-4 w-4" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Reset password dialog */}
      <Dialog open={!!resetUser} onOpenChange={(o) => !o && setResetUser(null)}>
        {resetUser && <ResetPasswordDialog user={resetUser} onDone={() => setResetUser(null)} />}
      </Dialog>
    </div>
  );
}

function CreateUserDialog({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = React.useState({ email: '', username: '', displayName: '', password: '', role: 'USER' });
  const [busy, setBusy] = React.useState(false);

  function set(k: string, v: string) { setForm((f) => ({ ...f, [k]: v })); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/api/admin/users', form);
      toast({ title: 'User created', variant: 'success' });
      onCreated();
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Create user</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1"><Label>Display name</Label><Input value={form.displayName} onChange={(e) => set('displayName', e.target.value)} required /></div>
        <div className="space-y-1"><Label>Username</Label><Input value={form.username} onChange={(e) => set('username', e.target.value)} required /></div>
        <div className="space-y-1"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required /></div>
        <div className="space-y-1"><Label>Password</Label><Input type="text" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Min 8 characters" required /></div>
        <div className="space-y-1">
          <Label>Role</Label>
          <select value={form.role} onChange={(e) => set('role', e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <DialogFooter><Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Create</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function ResetPasswordDialog({ user, onDone }: { user: AdminUser; onDone: () => void }) {
  const { toast } = useToast();
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/api/admin/users/${user.id}`, { password });
      toast({ title: 'Password reset', variant: 'success' });
      onDone();
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Reset password for {user.displayName}</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1"><Label>New password</Label><Input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" required /></div>
        <DialogFooter><Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Reset</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
