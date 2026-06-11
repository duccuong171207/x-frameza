'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Camera, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { SignUpModal } from '@/components/auth/signup-modal';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(
    params.get('error') === 'forbidden' ? 'You do not have access to that area.' : null,
  );
  const [loading, setLoading] = React.useState(false);
  const [signupOpen, setSignupOpen] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn('credentials', { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError(res.error === 'CredentialsSignin' ? 'Invalid email or password.' : res.error);
      return;
    }
    router.push(params.get('callbackUrl') || '/');
    router.refresh();
  }

  function fill(role: 'admin' | 'user') {
    if (role === 'admin') {
      setEmail('admin@xframeza.com');
      setPassword('Admin@123');
    } else {
      setEmail('avabennett@xframeza.com');
      setPassword('User@123');
    }
  }

  return (
    <div className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold">
            <Camera className="h-8 w-8 text-primary" />
            X Frameza
          </Link>
          <p className="mt-2 text-muted-foreground">Welcome back. Sign in to continue.</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={onSubmit} className="space-y-4">
              {error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="••••••••" />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign in
              </Button>
            </form>

            <div className="mt-6 rounded-lg border border-dashed p-4">
              <p className="text-xs font-medium text-muted-foreground">Demo accounts</p>
              <div className="mt-2 flex gap-2">
                <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => fill('admin')}>
                  Admin
                </Button>
                <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => fill('user')}>
                  User
                </Button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                Admin: admin@xframeza.com / Admin@123<br />
                User: avabennett@xframeza.com / User@123
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 flex items-center justify-center gap-1 text-sm text-muted-foreground">
          <Lock className="h-3.5 w-3.5" />
          No account?
          <button onClick={() => setSignupOpen(true)} className="font-medium text-primary hover:underline">
            Sign up
          </button>
        </div>
      </div>

      <SignUpModal open={signupOpen} onOpenChange={setSignupOpen} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="container py-20 text-center text-muted-foreground">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
