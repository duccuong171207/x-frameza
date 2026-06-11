'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Camera, Search, Upload, Bell, Menu, LogOut, User, LayoutDashboard, FolderHeart, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import { SignUpModal } from '@/components/auth/signup-modal';

export function Navbar({ siteName }: { siteName: string }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const [signupOpen, setSignupOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const user = session?.user as any;
  const isAdmin = user?.role === 'ADMIN';

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg shrink-0">
          <Camera className="h-6 w-6 text-primary" />
          <span className="hidden sm:inline">{siteName}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          <Link href="/explore" className="px-3 py-2 rounded-md hover:bg-accent">Explore</Link>
          <Link href="/explore?type=PHOTO" className="px-3 py-2 rounded-md hover:bg-accent">Photos</Link>
          <Link href="/explore?type=VIDEO" className="px-3 py-2 rounded-md hover:bg-accent">Videos</Link>
          <Link href="/collections" className="px-3 py-2 rounded-md hover:bg-accent">Collections</Link>
        </nav>

        <form onSubmit={onSearch} className="ml-auto hidden flex-1 max-w-md lg:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search photos, videos, creators…"
              className="pl-9"
            />
          </div>
        </form>

        <div className="ml-auto lg:ml-0 flex items-center gap-1">
          <Link href="/search" className="lg:hidden">
            <Button variant="ghost" size="icon" aria-label="Search"><Search className="h-5 w-5" /></Button>
          </Link>
          <ThemeToggle />

          {status === 'authenticated' && user ? (
            <>
              <Link href="/upload" className="hidden sm:block">
                <Button variant="ghost" size="icon" aria-label="Upload"><Upload className="h-5 w-5" /></Button>
              </Link>
              <Link href="/notifications">
                <Button variant="ghost" size="icon" aria-label="Notifications"><Bell className="h-5 w-5" /></Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="ml-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.image || undefined} alt={user.name || ''} />
                      <AvatarFallback>{(user.name || user.username || '?').slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span className="font-medium">{user.name}</span>
                      <span className="text-xs text-muted-foreground">@{user.username}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link href={`/u/${user.username}`}><User className="h-4 w-4" /> Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/upload"><Upload className="h-4 w-4" /> Upload</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/collections"><FolderHeart className="h-4 w-4" /> Collections</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/settings"><Settings className="h-4 w-4" /> Settings</Link></DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild><Link href="/admin"><LayoutDashboard className="h-4 w-4" /> Admin Dashboard</Link></DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/' })} className="text-destructive">
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
              <Button size="sm" onClick={() => setSignupOpen(true)}>Sign up</Button>
            </div>
          )}

          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t bg-background">
          <nav className="container flex flex-col py-2 text-sm">
            <Link href="/explore" className="px-2 py-3 rounded-md hover:bg-accent" onClick={() => setMobileOpen(false)}>Explore</Link>
            <Link href="/explore?type=PHOTO" className="px-2 py-3 rounded-md hover:bg-accent" onClick={() => setMobileOpen(false)}>Photos</Link>
            <Link href="/explore?type=VIDEO" className="px-2 py-3 rounded-md hover:bg-accent" onClick={() => setMobileOpen(false)}>Videos</Link>
            <Link href="/collections" className="px-2 py-3 rounded-md hover:bg-accent" onClick={() => setMobileOpen(false)}>Collections</Link>
            {user && <Link href="/upload" className="px-2 py-3 rounded-md hover:bg-accent" onClick={() => setMobileOpen(false)}>Upload</Link>}
          </nav>
        </div>
      )}

      <SignUpModal open={signupOpen} onOpenChange={setSignupOpen} />
    </header>
  );
}
