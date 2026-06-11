import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// DELETE /api/admin/comments/:id — moderate-remove any comment
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const comment = await prisma.comment.findUnique({ where: { id } });
    if (!comment) throw new ApiError(404, 'Comment not found.');
    await prisma.comment.delete({ where: { id } });
    await audit({ actorId: admin.id, action: 'comment.moderate_delete', entity: 'Comment', entityId: id });
    return NextResponse.json({ ok: true });
  });
}
