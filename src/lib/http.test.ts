import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  errorResponse,
  jsonError,
  jsonOk,
  parseJsonBody,
  zodFieldErrors,
  type ErrorCode,
} from './http';

describe('errorResponse', () => {
  it.each([
    ['BAD_REQUEST', 400],
    ['UNAUTHORIZED', 401],
    ['FORBIDDEN', 403],
    ['NOT_FOUND', 404],
    ['CONFLICT', 409],
    ['INTERNAL', 500],
  ] as const)('maps %s to %i with an error body', async (code: ErrorCode, status) => {
    const response = errorResponse({ code, message: 'Something went wrong' });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: 'Something went wrong' });
  });

  it('passes fieldErrors through when given', async () => {
    const response = errorResponse({
      code: 'BAD_REQUEST',
      message: 'Invalid input',
      fieldErrors: { name: ['Required'] },
    });
    expect(await response.json()).toEqual({
      error: 'Invalid input',
      fieldErrors: { name: ['Required'] },
    });
  });
});

describe('jsonError', () => {
  it('omits fieldErrors when undefined or empty', async () => {
    expect(jsonError(404, 'Not found').status).toBe(404);
    expect(await jsonError(404, 'Not found').json()).toEqual({ error: 'Not found' });
    expect(await jsonError(400, 'Invalid input', {}).json()).toEqual({ error: 'Invalid input' });
  });
});

describe('jsonOk', () => {
  it('defaults to status 200 and accepts a custom status', async () => {
    const ok = jsonOk({ id: 'duck-1' });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ id: 'duck-1' });

    const created = jsonOk({ id: 'duck-1' }, 201);
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ id: 'duck-1' });
  });
});

describe('zodFieldErrors', () => {
  it('groups messages by field name', () => {
    const schema = z.object({
      name: z.string().min(1, 'Name is required'),
      tags: z.array(z.string()).min(2, 'Add at least two tags'),
    });
    const result = schema.safeParse({ name: '', tags: ['ducks'] });
    if (result.success) throw new Error('expected validation to fail');
    expect(zodFieldErrors(result.error)).toEqual({
      name: ['Name is required'],
      tags: ['Add at least two tags'],
    });
  });

  it('puts form-level errors under _form', () => {
    const schema = z
      .object({ start: z.number(), end: z.number() })
      .refine(({ start, end }) => end > start, { message: 'End must be after start' });
    const result = schema.safeParse({ start: 5, end: 1 });
    if (result.success) throw new Error('expected validation to fail');
    expect(zodFieldErrors(result.error)).toEqual({ _form: ['End must be after start'] });
  });

  it('has no _form key when there are no form-level errors', () => {
    const schema = z
      .object({ start: z.number().min(0, 'Start must be positive'), end: z.number() })
      .refine(({ start, end }) => end > start, { message: 'End must be after start' });
    const result = schema.safeParse({ start: -1, end: 5 });
    if (result.success) throw new Error('expected validation to fail');
    const errors = zodFieldErrors(result.error);
    expect(errors).toEqual({ start: ['Start must be positive'] });
    expect(errors).not.toHaveProperty('_form');
  });
});

describe('parseJsonBody', () => {
  it('returns the parsed body for valid JSON', async () => {
    const request = new Request('http://localhost/api/products', {
      method: 'POST',
      body: JSON.stringify({ name: 'Rubber duck' }),
    });
    expect(await parseJsonBody(request)).toEqual({ ok: true, data: { name: 'Rubber duck' } });
  });

  it('returns a 400 response for malformed JSON', async () => {
    const request = new Request('http://localhost/api/products', { method: 'POST', body: '{' });
    const parsed = await parseJsonBody(request);
    if (parsed.ok) throw new Error('expected parsing to fail');
    expect(parsed.response.status).toBe(400);
    expect(await parsed.response.json()).toEqual({ error: 'Invalid JSON body' });
  });
});
