import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { categorySchema } from '@/lib/validators';
import { slugify } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// POST /api/admin/categories — create
export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const data = categorySchema.parse(await req.json());
    const slug = slugify(data.name);
    const exists = await prisma.category.findFirst({ where: { OR: [{ name: data.name }, { slug }] } });
    if (exists) throw new ApiError(409, 'Category already exists.');
    const category = await prisma.category.create({
      data: { name: data.name, slug, description: data.description ?? null },
    });
    return NextResponse.json(category, { status: 201 });
  });
}
