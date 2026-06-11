'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Loader2, Send, Trash2, MessageCircle, CornerDownRight } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api-client';
import { useToast } from '@/components/ui/toast';
import { timeAgo } from '@/lib/utils';

interface CommentNode {
  id: string;
  body: string;
  author: { username: string; displayName: string; avatarUrl?: string | null };
  createdAt: string;
  canDelete: boolean;
  replies: CommentNode[];
}

export function CommentSection({ mediaId }: { mediaId: string }) {
  const { status } = useSession();
  const { toast } = useToast();
  const [comments, setComments] = React.useState<CommentNode[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [body, setBody] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [replyTo, setReplyTo] = React.useState<string | null>(null);
  const [replyBody, setReplyBody] = React.useState('');

  const load = React.useCallback(async () => {
    try {
      const res = await api.get<{ comments: CommentNode[] }>(`/api/media/${mediaId}/comments`);
      setComments(res.comments);
    } finally {
      setLoading(false);
    }
  }, [mediaId]);

  React.useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || submitting) return;
    setSubmitting(true);
    try {
      await api.post(`/api/media/${mediaId}/comments`, { body: body.trim() });
      setBody('');
      await load();
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReply(parentId: string) {
    if (!replyBody.trim()) return;
    try {
      await api.post(`/api/media/${mediaId}/comments`, { body: replyBody.trim(), parentId });
      setReplyBody('');
      setReplyTo(null);
      await load();
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.del(`/api/comments/${id}`);
      await load();
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message, variant: 'error' });
    }
  }

  const total = comments.reduce((n, c) => n + 1 + c.replies.length, 0);

  function CommentItem({ c, depth = 0 }: { c: CommentNode; depth?: number }) {
    return (
      <div className={depth > 0 ? 'ml-8 mt-3 border-l pl-4' : ''}>
        <div className="flex gap-3">
          <Link href={`/u/${c.author.username}`}>
            <Avatar className="h-8 w-8">
              <AvatarImage src={c.author.avatarUrl || undefined} />
              <AvatarFallback>{c.author.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1">
            <div className="rounded-lg bg-muted px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <Link href={`/u/${c.author.username}`} className="text-sm font-medium hover:underline">
                  {c.author.displayName}
                </Link>
                <span className="text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm">{c.body}</p>
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
              {status === 'authenticated' && depth === 0 && (
                <button onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className="hover:text-foreground">
                  Reply
                </button>
              )}
              {c.canDelete && (
                <button onClick={() => remove(c.id)} className="flex items-center gap-1 hover:text-destructive">
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              )}
            </div>

            {replyTo === c.id && (
              <div className="mt-2 flex gap-2">
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write a reply…"
                  className="min-h-[60px]"
                />
                <Button size="sm" onClick={() => submitReply(c.id)}><CornerDownRight className="h-4 w-4" /></Button>
              </div>
            )}

            {c.replies.map((r) => (
              <CommentItem key={r.id} c={r} depth={depth + 1} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-xl border p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
        <MessageCircle className="h-5 w-5" /> Comments {total > 0 && <span className="text-muted-foreground">({total})</span>}
      </h2>

      {status === 'authenticated' ? (
        <form onSubmit={submit} className="mb-6 flex gap-2">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Share your thoughts…" />
          <Button type="submit" disabled={submitting || !body.trim()}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      ) : (
        <p className="mb-6 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link> to join the conversation.
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : comments.length ? (
        <div className="space-y-5">
          {comments.map((c) => <CommentItem key={c.id} c={c} />)}
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">No comments yet. Be the first.</p>
      )}
    </section>
  );
}
