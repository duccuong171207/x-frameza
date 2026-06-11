import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from './auth';
import { prisma } from './prisma';

export type Role = 'GUEST' | 'USER' | 'ADMIN';

export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
  role: Role;
  username: string;
}

/** Returns the authenticated user from the session, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  return session.user as unknown as SessionUser;
}

/** Throws a 401 response if no user; returns the user otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, 'Authentication required.');
  return user;
}

/** Throws unless the user has the ADMIN role. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') throw new ApiError(403, 'Administrator access required.');
  return user;
}

/** Confirms the account still exists and is active (defends against stale tokens). */
export async function requireActiveUser(): Promise<SessionUser> {
  const user = await requireUser();
  const db = await prisma.user.findUnique({
    where: { id: user.id },
    select: { status: true, role: true },
  });
  if (!db || db.status === 'SUSPENDED') {
    throw new ApiError(403, 'Account is not active.');
  }
  return { ...user, role: db.role };
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps a route handler, converting ApiError + validation errors into JSON responses. */
export function handle<T>(fn: () => Promise<T>) {
  return fn().catch((err: unknown) => {
    if (err instanceof ApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err && typeof err === 'object' && 'issues' in err) {
      return NextResponse.json(
        { error: 'Validation failed', issues: (err as any).issues },
        { status: 422 },
      );
    }
    console.error('[api] unhandled error', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  });
}
