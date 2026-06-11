import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ProfileSettingsForm } from '@/components/settings/profile-settings-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect('/login?callbackUrl=/settings');

  const user = await prisma.user.findUnique({
    where: { id: (session.user as any).id },
    select: {
      username: true, displayName: true, bio: true, location: true,
      website: true, avatarUrl: true, coverUrl: true,
    },
  });
  if (!user) redirect('/login');

  return (
    <div className="container max-w-2xl py-8">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mt-1 text-muted-foreground">Manage your public profile.</p>
      <div className="mt-6">
        <ProfileSettingsForm user={user} />
      </div>
    </div>
  );
}
