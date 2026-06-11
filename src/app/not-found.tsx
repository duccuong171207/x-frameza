import Link from 'next/link';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center text-center">
      <Camera className="h-12 w-12 text-primary" />
      <h1 className="mt-4 text-4xl font-bold">404</h1>
      <p className="mt-2 text-muted-foreground">We couldn&apos;t find what you were looking for.</p>
      <Link href="/" className="mt-6"><Button>Back to home</Button></Link>
    </div>
  );
}
