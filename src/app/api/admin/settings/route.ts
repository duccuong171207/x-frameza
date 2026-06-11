import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, handle } from '@/lib/rbac';
import { settingsSchema } from '@/lib/validators';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// GET /api/admin/settings — all site settings
export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const rows = await prisma.siteSetting.findMany();
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    return NextResponse.json({ settings });
  });
}

// PUT /api/admin/settings — upsert a map of settings
export async function PUT(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const data = settingsSchema.parse(await req.json());
    await Promise.all(
      Object.entries(data).map(([key, value]) =>
        prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } }),
      ),
    );
    await audit({ actorId: admin.id, action: 'settings.update', entity: 'SiteSetting', metadata: data });
    return NextResponse.json({ ok: true });
  });
}
