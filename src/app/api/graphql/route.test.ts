import { afterEach, describe, expect, it, vi } from 'vitest';

type GraphQLBody = { data?: Record<string, unknown>; errors?: { message: string }[] };

async function loadRoute(nodeEnv: 'development' | 'production') {
  vi.stubEnv('NODE_ENV', nodeEnv);
  vi.resetModules();
  return import('./route');
}

async function query(route: Awaited<ReturnType<typeof loadRoute>>, source: string) {
  const response = await route.POST(
    new Request('http://localhost/api/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: source }),
    }),
  );
  return { response, body: (await response.json()) as GraphQLBody };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('graphql route', () => {
  it('exports GET', async () => {
    const route = await loadRoute('development');
    expect(route.GET).toBeTypeOf('function');
  });

  describe('in development', () => {
    it('resolves hello', async () => {
      const { response, body } = await query(await loadRoute('development'), '{ hello }');
      expect(response.status).toBe(200);
      expect(body.data?.hello).toBe('Hello from Duck GraphQL!');
    });

    it('allows introspection', async () => {
      const { body } = await query(
        await loadRoute('development'),
        '{ __schema { types { name } } }',
      );
      expect(body.errors).toBeUndefined();
      expect(body.data?.__schema).toBeDefined();
    });
  });

  describe('in production', () => {
    it('resolves hello', async () => {
      const { response, body } = await query(await loadRoute('production'), '{ hello }');
      expect(response.status).toBe(200);
      expect(body.data?.hello).toBe('Hello from Duck GraphQL!');
    });

    it('rejects introspection', async () => {
      const { body } = await query(
        await loadRoute('production'),
        '{ __schema { types { name } } }',
      );
      expect(body.errors?.[0]?.message).toMatch(/introspection/i);
    });
  });
});
