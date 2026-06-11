import Link from 'next/link';
import { Camera } from 'lucide-react';

export function Footer({ siteName, tagline }: { siteName: string; tagline: string }) {
  return (
    <footer className="border-t bg-card/50">
      <div className="container py-10">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <Camera className="h-6 w-6 text-primary" />
              {siteName}
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">{tagline}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              A curated, invite-only media platform. Public registration is disabled.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <h4 className="text-sm font-semibold">Discover</h4>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li><Link href="/explore" className="hover:text-foreground">Explore</Link></li>
                <li><Link href="/explore?type=PHOTO" className="hover:text-foreground">Photos</Link></li>
                <li><Link href="/explore?type=VIDEO" className="hover:text-foreground">Videos</Link></li>
                <li><Link href="/collections" className="hover:text-foreground">Collections</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold">Company</h4>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li><Link href="/search" className="hover:text-foreground">Search</Link></li>
                <li><Link href="/login" className="hover:text-foreground">Sign in</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold">Legal</h4>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li><span className="cursor-default">Privacy</span></li>
                <li><span className="cursor-default">Terms</span></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 border-t pt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {siteName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
