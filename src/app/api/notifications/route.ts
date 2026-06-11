import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireActiveUser, handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/notifications — own notifications
export async function GET() {
  return handle(async () => {
    const me = await requireActiveUser();
    const notifications = await prisma.notification.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { actor: { select: { username: true, displayName: true, avatarUrl: true } } },
    });
    const unread = await prisma.notification.count({ where: { userId: me.id, read: false } });
    return NextResponse.json({ notifications, unread });
  });
}

// POST /api/notifications — mark all read
export async function POST() {
  return handle(async () => {
    const me = await requireActiveUser();
    await prisma.notification.updateMany({
      where: { userId: me.id, read: false },
      data: { read: true },
    });
    return NextResponse.json({ ok: true });
  });
}
