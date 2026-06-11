import Link from 'next/link';
import { Users, Image as ImageIcon, Film, MessageSquare, HardDrive, FolderHeart } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { formatBytes, formatNumber, timeAgo } from '@/lib/utils';
import { ActivityChart } from '@/components/admin/activity-chart';

export const dynamic = 'force-dynamic';

async function getStats() {
  const [users, photos, videos, comments, collections, storageAgg] = await Promise.all([
    prisma.user.count(),
    prisma.media.count({ where: { type: 'PHOTO' } }),
    prisma.media.count({ where: { type: 'VIDEO' } }),
    prisma.comment.count(),
    prisma.collection.count(),
    prisma.media.aggregate({ _sum: { sizeBytes: true } }),
  ]);

  const since = new Date(Date.now() - 14 * 86400_000);
  const [recentMedia, recentComments, recent] = await Promise.all([
    prisma.media.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.comment.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.media.findMany({
      take: 8, orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, type: true, thumbnailUrl: true, slug: true, createdAt: true, author: { select: { username: true } } },
    }),
  ]);

  const days: Record<string, { uploads: number; comments: number }> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    days[d] = { uploads: 0, comments: 0 };
  }
  for (const m of recentMedia) { const k = m.createdAt.toISOString().slice(0, 10); if (days[k]) days[k].uploads++; }
  for (const c of recentComments) { const k = c.createdAt.toISOString().slice(0, 10); if (days[k]) days[k].comments++; }

  return {
    totals: { users, photos, videos, comments, collections, storageBytes: storageAgg._sum.sizeBytes || 0 },
    activity: Object.entries(days).map(([date, v]) => ({ date, ...v })),
    recent,
  };
}

export default async function AdminDashboard() {
  const { totals, activity, recent } = await getStats();

  const cards = [
    { label: 'Users', value: totals.users, icon: Users, color: 'text-blue-500' },
    { label: 'Photos', value: totals.photos, icon: ImageIcon, color: 'text-green-500' },
    { label: 'Videos', value: totals.videos, icon: Film, color: 'text-purple-500' },
    { label: 'Comments', value: totals.comments, icon: MessageSquare, color: 'text-amber-500' },
    { label: 'Collections', value: totals.collections, icon: FolderHeart, color: 'text-pink-500' },
    { label: 'Storage', value: formatBytes(totals.storageBytes), icon: HardDrive, color: 'text-cyan-500', raw: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your platform.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{c.label}</span>
                <Icon className={`h-5 w-5 ${c.color}`} />
              </div>
              <p className="mt-2 text-2xl font-bold">{c.raw ? c.value : formatNumber(c.value as number)}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-semibold">Daily activity (14 days)</h2>
        <ActivityChart data={activity} />
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-semibold">Recent uploads</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {recent.map((m) => (
            <Link key={m.id} href={`/media/${m.slug}`} className="flex items-center gap-3 rounded-lg border p-2 hover:bg-accent">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-muted">
                {m.thumbnailUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={m.thumbnailUrl} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{m.title}</p>
                <p className="truncate text-xs text-muted-foreground">{m.type} · @{m.author.username} · {timeAgo(m.createdAt)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
