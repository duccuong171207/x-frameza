import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { adminUserCreateSchema } from '@/lib/validators';
import { audit } from '@/lib/audit';
import { clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// GET /api/admin/users?q= — list users
export async function GET(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const q = new URL(req.url).searchParams.get('q')?.trim();
    const where = q
      ? {
          OR: [
            { email: { contains: q, mode: 'insensitive' as const } },
            { username: { contains: q, mode: 'insensitive' as const } },
            { displayName: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, email: true, username: true, displayName: true, role: true,
        status: true, avatarUrl: true, createdAt: true,
        _count: { select: { photos: true, comments: true } },
      },
    });
    return NextResponse.json({ users });
  });
}

// POST /api/admin/users — create a user (admin-only account creation)
export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const data = adminUserCreateSchema.parse(await req.json());

    const exists = await prisma.user.findFirst({
      where: { OR: [{ email: data.email.toLowerCase() }, { username: data.username.toLowerCase() }] },
    });
    if (exists) throw new ApiError(409, 'Email or username already in use.');

    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        username: data.username.toLowerCase(),
        displayName: data.displayName,
        passwordHash: await bcrypt.hash(data.password, 10),
        role: data.role ?? 'USER',
        bio: data.bio ?? null,
      },
      select: { id: true, email: true, username: true, displayName: true, role: true, status: true, createdAt: true },
    });

    await audit({ actorId: admin.id, action: 'user.create', entity: 'User', entityId: user.id, ip: clientIp(req), metadata: { role: user.role } });
    return NextResponse.json(user, { status: 201 });
  });
}
