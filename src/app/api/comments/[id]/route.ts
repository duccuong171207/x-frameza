import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireActiveUser, ApiError, handle } from '@/lib/rbac';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// DELETE /api/comments/:id — author or admin
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const me = await requireActiveUser();
    const comment = await prisma.comment.findUnique({ where: { id } });
    if (!comment) throw new ApiError(404, 'Comment not found.');
    if (comment.authorId !== me.id && me.role !== 'ADMIN') throw new ApiError(403, 'Not allowed.');

    await prisma.comment.delete({ where: { id } });
    await audit({ actorId: me.id, action: 'comment.delete', entity: 'Comment', entityId: id });
    return NextResponse.json({ ok: true });
  });
}
