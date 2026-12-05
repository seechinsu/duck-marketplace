import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import proxy, { config } from './proxy';

const { protect } = vi.hoisted(() => ({ protect: vi.fn() }));
vi.mock('@clerk/nextjs/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@clerk/nextjs/server')>()),
  clerkMiddleware:
    (handler: (auth: { protect: typeof protect }, req: NextRequest) => Promise<void>) =>
    (req: NextRequest) =>
      handler({ protect }, req),
}));

async function request(path: string) {
  const req = new NextRequest(`https://example.test${path}`);
  expect(unstable_doesMiddlewareMatch({ config, url: req.url })).toBe(true);
  await Reflect.apply(proxy, undefined, [req]);
}

beforeEach(() => {
  protect.mockClear();
});

it.each(['/dashboard', '/dashboard/activity', '/user-profile', '/user-profile/security.test'])(
  'requires a Clerk session at %s',
  async (path) => {
    await request(path);
    expect(protect).toHaveBeenCalledOnce();
  },
);

it.each(['/sign-in', '/sign-up', '/api/webhooks/clerk', '/api/health-check.test'])(
  'leaves %s public',
  async (path) => {
    await request(path);
    expect(protect).not.toHaveBeenCalled();
  },
);

it.each(['/api/health', '/api/health?ready=1', '/api/health/'])('skips Clerk at %s', (url) => {
  expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
});
