import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { timeAgo, formatNumber } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Heart, Eye } from 'lucide-react';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Reports' };

export default async function AdminReportsPage() {
  const [logs, topMedia, topCreators, engagement] = await Promise.all([
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: { actor: { select: { username: true, displayName: true } } },
    }),
    prisma.media.findMany({
      orderBy: { viewCount: 'desc' },
      take: 8,
      select: { id: true, title: true, slug: true, viewCount: true, type: true, _count: { select: { likes: true } } },
    }),
    prisma.user.findMany({
      orderBy: { photos: { _count: 'desc' } },
      take: 8,
      select: { username: true, displayName: true, _count: { select: { photos: true, followers: true } } },
    }),
    Promise.all([prisma.like.count(), prisma.favorite.count(), prisma.follow.count()]),
  ]);

  const [totalLikes, totalFavorites, totalFollows] = engagement;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports & analytics</h1>
        <p className="text-muted-foreground">Platform engagement and the audit trail.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Stat icon={<Heart className="h-5 w-5 text-red-500" />} label="Total likes" value={totalLikes} />
        <Stat icon={<TrendingUp className="h-5 w-5 text-green-500" />} label="Total favorites" value={totalFavorites} />
        <Stat icon={<Eye className="h-5 w-5 text-blue-500" />} label="Total follows" value={totalFollows} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Most viewed media">
          {topMedia.map((m, i) => (
            <Link key={m.id} href={`/media/${m.slug}`} className="flex items-center justify-between rounded-md px-2 py-2 hover:bg-accent">
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-5 text-muted-foreground">{i + 1}</span>
                <span className="truncate">{m.title}</span>
              </span>
              <span className="text-sm text-muted-foreground shrink-0">{formatNumber(m.viewCount)} views</span>
            </Link>
          ))}
        </Panel>

        <Panel title="Top creators">
          {topCreators.map((u, i) => (
            <Link key={u.username} href={`/u/${u.username}`} className="flex items-center justify-between rounded-md px-2 py-2 hover:bg-accent">
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-5 text-muted-foreground">{i + 1}</span>
                <span className="truncate">{u.displayName}</span>
              </span>
              <span className="text-sm text-muted-foreground shrink-0">{u._count.photos} uploads · {u._count.followers} followers</span>
            </Link>
          ))}
        </Panel>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-semibold">Audit log</h2>
        <div className="space-y-1">
          {logs.length ? logs.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-2 border-b py-2 text-sm last:border-0">
              <div className="flex items-center gap-2 min-w-0">
                <Badge variant="outline" className="shrink-0">{l.action}</Badge>
                <span className="truncate text-muted-foreground">
                  {l.actor ? `@${l.actor.username}` : 'system'} · {l.entity}{l.entityId ? ` (${l.entityId.slice(0, 8)})` : ''}
                </span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(l.createdAt)}</span>
            </div>
          )) : (
            <p className="py-6 text-center text-muted-foreground">No audit entries yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-bold">{formatNumber(value)}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <div>{children}</div>
    </div>
  );
}
