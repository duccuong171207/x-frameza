import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { notify } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// POST /api/users/:username/follow — toggle follow
export async function POST(req: Request, { params }: { params: Promise<{ username: string }> }) {
  return handle(async () => {
    const { username } = await params;
    const me = await requireActiveUser();
    const target = await prisma.user.findUnique({ where: { username }, select: { id: true, displayName: true, username: true } });
    if (!target) throw new ApiError(404, 'User not found.');
    if (target.id === me.id) throw new ApiError(400, 'You cannot follow yourself.');

    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: me.id, followingId: target.id } },
    });

    let following: boolean;
    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      following = false;
    } else {
      await prisma.follow.create({ data: { followerId: me.id, followingId: target.id } });
      following = true;
      await notify({
        userId: target.id,
        actorId: me.id,
        type: 'FOLLOW',
        message: `${me.name || me.username} started following you`,
        link: `/u/${me.username}`,
      });
    }

    const count = await prisma.follow.count({ where: { followingId: target.id } });
    return NextResponse.json({ following, count });
  });
}
