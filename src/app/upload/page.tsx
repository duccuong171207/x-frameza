import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { getCategories } from '@/lib/data';
import { UploadForm } from '@/components/upload/upload-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Upload' };

export default async function UploadPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect('/login?callbackUrl=/upload');

  const categories = await getCategories();

  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-3xl font-bold">Upload media</h1>
      <p className="mt-1 text-muted-foreground">Share a photo or video with the community.</p>
      <div className="mt-6">
        <UploadForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
    </div>
  );
}
