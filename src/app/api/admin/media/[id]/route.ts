import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/media/:id — moderate (status, featured, visibility)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const data: any = {};
    if (['PUBLISHED', 'PENDING', 'REMOVED'].includes(body.status)) data.status = body.status;
    if (typeof body.featured === 'boolean') data.featured = body.featured;
    if (['PUBLIC', 'PRIVATE'].includes(body.visibility)) data.visibility = body.visibility;

    const media = await prisma.media.update({ where: { id }, data });
    await audit({ actorId: admin.id, action: 'media.moderate', entity: 'Media', entityId: id, metadata: data });
    return NextResponse.json({ ok: true, media: { id: media.id, status: media.status, featured: media.featured } });
  });
}

// DELETE /api/admin/media/:id
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) throw new ApiError(404, 'Media not found.');
    await prisma.media.delete({ where: { id } });
    await audit({ actorId: admin.id, action: 'media.delete', entity: 'Media', entityId: id });
    return NextResponse.json({ ok: true });
  });
}
