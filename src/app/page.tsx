import Link from 'next/link';
import { ArrowRight, Sparkles, TrendingUp, Clock, Camera } from 'lucide-react';
import { getFeatured, getTrending, getMediaFeed, getCategories, getSiteSettings } from '@/lib/data';
import { MediaGrid } from '@/components/media/media-grid';
import { Button } from '@/components/ui/button';
import { HeroSearch } from '@/components/home/hero-search';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [featured, trending, latest, categories, settings] = await Promise.all([
    getFeatured(8),
    getTrending(8),
    getMediaFeed({ sort: 'latest', take: 16 }),
    getCategories(),
    getSiteSettings(),
  ]);

  const heroImage = featured[0]?.fileUrl || latest.items[0]?.fileUrl;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        {heroImage && (
          <div className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImage} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/70 to-background" />
          </div>
        )}
        <div className="container relative py-24 sm:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Curated photography & film
            </div>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-6xl">
              {settings.heroHeading || 'Capture. Share. Inspire.'}
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-balance text-lg text-muted-foreground">
              {settings.heroSubheading ||
                'A curated home for photography and film. Discover work from a community of invited creators.'}
            </p>
            <div className="mt-8">
              <HeroSearch />
            </div>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link href="/explore">
                <Button size="lg">Start exploring <ArrowRight className="h-4 w-4" /></Button>
              </Link>
              <Link href="/explore?type=VIDEO">
                <Button size="lg" variant="outline">Watch films</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="container py-12">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/explore?category=${c.slug}`}
                className="rounded-full border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
              >
                {c.name} <span className="text-muted-foreground">{c.count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured */}
      {featured.length > 0 && (
        <Section title="Featured" icon={<Sparkles className="h-5 w-5 text-primary" />} href="/explore?sort=popular">
          <MediaGrid items={featured} />
        </Section>
      )}

      {/* Trending */}
      {trending.length > 0 && (
        <Section title="Trending now" icon={<TrendingUp className="h-5 w-5 text-primary" />} href="/explore?sort=trending">
          <MediaGrid items={trending} />
        </Section>
      )}

      {/* Latest */}
      <Section title="Latest uploads" icon={<Clock className="h-5 w-5 text-primary" />} href="/explore?sort=latest">
        <MediaGrid items={latest.items} />
      </Section>

      {/* CTA */}
      <section className="container py-16">
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-10 text-center">
          <Camera className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-4 text-2xl font-bold">An invite-only creative community</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            X Frameza is curated. Accounts are created by administrators. Already a member?
          </p>
          <Link href="/login" className="mt-6 inline-block">
            <Button size="lg">Sign in to your account</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

function Section({
  title,
  icon,
  href,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section className="container py-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-2xl font-bold">{icon} {title}</h2>
        <Link href={href} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      {children}
    </section>
  );
}
