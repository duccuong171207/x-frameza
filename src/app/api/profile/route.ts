import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireActiveUser, handle } from '@/lib/rbac';
import { profileUpdateSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

// PATCH /api/profile — update own profile
export async function PATCH(req: Request) {
  return handle(async () => {
    const me = await requireActiveUser();
    const data = profileUpdateSchema.parse(await req.json());
    const user = await prisma.user.update({
      where: { id: me.id },
      data,
      select: {
        id: true, username: true, displayName: true, bio: true,
        avatarUrl: true, coverUrl: true, location: true, website: true,
      },
    });
    return NextResponse.json(user);
  });
}
