'use client';

import * as React from 'react';
import { useSession } from 'next-auth/react';
import { UserPlus, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';

export function FollowButton({
  username,
  initialFollowing = false,
  compact = false,
}: {
  username: string;
  initialFollowing?: boolean;
  compact?: boolean;
}) {
  const { status } = useSession();
  const { toast } = useToast();
  const [following, setFollowing] = React.useState(initialFollowing);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => setFollowing(initialFollowing), [initialFollowing]);

  async function toggle() {
    if (status !== 'authenticated') {
      toast({ title: 'Sign in required', description: 'Log in to follow creators.', variant: 'error' });
      return;
    }
    if (busy) return;
    setBusy(true);
    setFollowing((v) => !v);
    try {
      const res = await api.post<{ following: boolean }>(`/api/users/${username}/follow`);
      setFollowing(res.following);
    } catch (e: any) {
      setFollowing((v) => !v);
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      onClick={toggle}
      disabled={busy}
      size={compact ? 'sm' : 'default'}
      variant={following ? 'outline' : 'default'}
    >
      {following ? <><UserCheck className="h-4 w-4" /> Following</> : <><UserPlus className="h-4 w-4" /> Follow</>}
    </Button>
  );
}
