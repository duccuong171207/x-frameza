import { getSiteSettings } from '@/lib/data';
import { AdminSettings } from '@/components/admin/admin-settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Settings' };

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();
  return <AdminSettings initial={settings} />;
}
