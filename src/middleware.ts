import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

/**
 * Route protection at the edge.
 *  - /admin/*    : ADMIN only
 *  - /upload, /settings, /collections/new, /notifications : authenticated users
 * Everything else is public (guest-browsable).
 */
export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    if (pathname.startsWith('/admin')) {
      if (token?.role !== 'ADMIN') {
        return NextResponse.redirect(new URL('/login?error=forbidden', req.url));
      }
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;
        const protectedPrefixes = ['/admin', '/upload', '/settings', '/notifications'];
        const isProtected = protectedPrefixes.some((p) => pathname.startsWith(p));
        // Public routes: always authorized. Protected routes: require a token.
        return isProtected ? !!token : true;
      },
    },
    pages: { signIn: '/login' },
  },
);

export const config = {
  matcher: ['/admin/:path*', '/upload/:path*', '/settings/:path*', '/notifications/:path*'],
};
