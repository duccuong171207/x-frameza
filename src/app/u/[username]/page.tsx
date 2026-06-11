import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, LinkIcon, Calendar, Shield } from 'lucide-react';
import { getProfile } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { MediaGrid } from '@/components/media/media-grid';
import { FollowButton } from '@/components/profile/follow-button';
import { formatNumber } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return { title: 'Profile not found' };
  return { title: `${profile.displayName} (@${profile.username})`, description: profile.bio || undefined };
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) notFound();

  const photos = profile.media.filter((m) => m.type === 'PHOTO');
  const videos = profile.media.filter((m) => m.type === 'VIDEO');

  return (
    <div>
      {/* Cover */}
      <div className="relative h-48 w-full bg-muted sm:h-64">
        {profile.coverUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={profile.coverUrl} alt="" className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
      </div>

      <div className="container -mt-16 pb-12">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <Avatar className="h-28 w-28 border-4 border-background">
              <AvatarImage src={profile.avatarUrl || undefined} />
              <AvatarFallback className="text-2xl">{profile.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="pb-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{profile.displayName}</h1>
                {profile.role === 'ADMIN' && <Badge variant="secondary"><Shield className="mr-1 h-3 w-3" /> Admin</Badge>}
              </div>
              <p className="text-muted-foreground">@{profile.username}</p>
            </div>
          </div>
          <div className="pb-2">
            {profile.isSelf ? (
              <Link href="/settings"><Button variant="outline">Edit profile</Button></Link>
            ) : (
              <FollowButton username={profile.username} initialFollowing={profile.isFollowing} />
            )}
          </div>
        </div>

        {profile.bio && <p className="mt-4 max-w-2xl text-sm">{profile.bio}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {profile.location && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {profile.location}</span>}
          {profile.website && (
            <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-foreground">
              <LinkIcon className="h-4 w-4" /> {profile.website.replace(/^https?:\/\//, '')}
            </a>
          )}
          <span className="flex items-center gap-1"><Calendar className="h-4 w-4" /> Joined {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        </div>

        {/* Stats */}
        <div className="mt-5 flex gap-6 border-y py-4">
          <Stat label="Uploads" value={profile.counts.uploads} />
          <Stat label="Photos" value={profile.counts.photos} />
          <Stat label="Videos" value={profile.counts.videos} />
          <Stat label="Followers" value={profile.counts.followers} />
          <Stat label="Following" value={profile.counts.following} />
        </div>

        {/* Galleries */}
        <Tabs defaultValue="all" className="mt-6">
          <TabsList>
            <TabsTrigger value="all">All ({profile.media.length})</TabsTrigger>
            <TabsTrigger value="photos">Photos ({photos.length})</TabsTrigger>
            <TabsTrigger value="videos">Videos ({videos.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="all"><MediaGrid items={profile.media} /></TabsContent>
          <TabsContent value="photos"><MediaGrid items={photos} /></TabsContent>
          <TabsContent value="videos"><MediaGrid items={videos} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xl font-bold">{formatNumber(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
