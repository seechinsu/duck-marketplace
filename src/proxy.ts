import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher(['/dashboard(.*)', '/user-profile(.*)']);

export default clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) await auth.protect();
});

export const config = {
  // Keep health probes independent of Clerk, including the API catch-all.
  matcher: [
    '/((?!api/health/?$|.+\\.[\\w]+$|_next).*)',
    '/',
    '/(api(?!/health/?$)|trpc)(.*)',
    '/dashboard/:path*',
    '/user-profile/:path*',
  ],
};
