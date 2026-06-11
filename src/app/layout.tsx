import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { getSiteSettings } from '@/lib/data';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'X Frameza — Capture. Share. Inspire.',
    template: '%s · X Frameza',
  },
  description:
    'X Frameza is a curated media-sharing platform for photography and film. Discover work from a community of invited creators.',
  keywords: ['photography', 'video', 'gallery', 'portfolio', 'photo sharing', 'X Frameza'],
  authors: [{ name: 'X Frameza' }],
  openGraph: {
    type: 'website',
    siteName: 'X Frameza',
    title: 'X Frameza — Capture. Share. Inspire.',
    description: 'A curated home for photography and film.',
    url: siteUrl,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'X Frameza — Capture. Share. Inspire.',
    description: 'A curated home for photography and film.',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0f1a' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings().catch(() => ({}) as Record<string, string>);

  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen bg-background font-sans">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar siteName={settings.siteName || 'X Frameza'} />
            <main className="flex-1">{children}</main>
            <Footer siteName={settings.siteName || 'X Frameza'} tagline={settings.tagline || 'Capture. Share. Inspire.'} />
          </div>
        </Providers>
      </body>
    </html>
  );
}
