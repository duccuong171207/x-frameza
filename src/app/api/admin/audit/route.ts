import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/admin/audit — recent audit logs (Reports section)
export async function GET(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const entity = new URL(req.url).searchParams.get('entity');
    const logs = await prisma.auditLog.findMany({
      where: entity ? { entity } : {},
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actor: { select: { username: true, displayName: true } } },
    });
    return NextResponse.json({ logs });
  });
}
