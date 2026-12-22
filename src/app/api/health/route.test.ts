import { NextRequest } from 'next/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { GET } from './route';

const { queryRaw } = vi.hoisted(() => ({ queryRaw: vi.fn() }));
vi.mock('@/lib/db', () => ({ prisma: { $queryRaw: queryRaw } }));

function probe(query = '') {
  return GET(new NextRequest(`http://localhost/api/health${query}`));
}

beforeEach(() => {
  queryRaw.mockReset();
});

it.each(['', '?ready=0'])('reports liveness without querying the database (%s)', async (query) => {
  const response = await probe(query);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(queryRaw).not.toHaveBeenCalled();
});

it('reports readiness after a successful database query', async () => {
  queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
  const response = await probe('?ready=1');
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(queryRaw).toHaveBeenCalledExactlyOnceWith(['SELECT 1']);
});

it('reports unavailable without exposing database errors', async () => {
  queryRaw.mockRejectedValueOnce(new Error('database connection failed'));
  const response = await probe('?ready=1');
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: 'unavailable' });
  expect(response.headers.get('cache-control')).toBe('no-store');
});
