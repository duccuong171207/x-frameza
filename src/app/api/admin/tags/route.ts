import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, ApiError, handle } from '@/lib/rbac';
import { tagSchema } from '@/lib/validators';
import { slugify } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// POST /api/admin/tags — create
export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const data = tagSchema.parse(await req.json());
    const slug = slugify(data.name);
    const exists = await prisma.tag.findFirst({ where: { OR: [{ name: data.name }, { slug }] } });
    if (exists) throw new ApiError(409, 'Tag already exists.');
    const tag = await prisma.tag.create({ data: { name: data.name.toLowerCase(), slug } });
    return NextResponse.json(tag, { status: 201 });
  });
}
