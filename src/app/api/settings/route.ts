import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handle } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

// GET /api/settings — public-safe subset of site settings
const PUBLIC_KEYS = ['siteName', 'tagline', 'heroHeading', 'heroSubheading', 'registrationEnabled'];

export async function GET() {
  return handle(async () => {
    const rows = await prisma.siteSetting.findMany({ where: { key: { in: PUBLIC_KEYS } } });
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.key] = r.value;
    return NextResponse.json({ settings });
  });
}
