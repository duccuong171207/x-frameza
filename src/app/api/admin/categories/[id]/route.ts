import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { categorySchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/categories/:id
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin();
    const { id } = await params;
    const data = categorySchema.parse(await req.json());
    const category = await prisma.category.update({
      where: { id },
      data: { name: data.name, description: data.description ?? null },
    });
    return NextResponse.json(category);
  });
}

// DELETE /api/admin/categories/:id
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin();
    const { id } = await params;
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
