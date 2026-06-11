import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { adminUserUpdateSchema, adminResetPasswordSchema } from '@/lib/validators';
import { audit } from '@/lib/audit';
import { clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/users/:id — edit role/status/profile; body.password resets password
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, 'User not found.');

    const raw = await req.json();

    // Password reset path.
    if (raw.password !== undefined) {
      const { password } = adminResetPasswordSchema.parse(raw);
      await prisma.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
      await audit({ actorId: admin.id, action: 'user.reset_password', entity: 'User', entityId: id, ip: clientIp(req) });
      return NextResponse.json({ ok: true });
    }

    const data = adminUserUpdateSchema.parse(raw);

    // Guard: don't let the last admin be demoted or suspended.
    if ((data.role === 'USER' || data.status === 'SUSPENDED') && target.role === 'ADMIN') {
      const adminCount = await prisma.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } });
      if (adminCount <= 1) throw new ApiError(400, 'Cannot demote or suspend the last active admin.');
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, username: true, displayName: true, role: true, status: true },
    });
    await audit({ actorId: admin.id, action: 'user.update', entity: 'User', entityId: id, ip: clientIp(req), metadata: data as any });
    return NextResponse.json(user);
  });
}

// DELETE /api/admin/users/:id
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    if (id === admin.id) throw new ApiError(400, 'You cannot delete your own account.');
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, 'User not found.');
    if (target.role === 'ADMIN') {
      const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
      if (adminCount <= 1) throw new ApiError(400, 'Cannot delete the last admin.');
    }
    await prisma.user.delete({ where: { id } });
    await audit({ actorId: admin.id, action: 'user.delete', entity: 'User', entityId: id, ip: clientIp(req) });
    return NextResponse.json({ ok: true });
  });
}
