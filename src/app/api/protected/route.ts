import { z } from 'zod';
import { getCurrentUser, getLiveProfile } from '@/lib/auth/identity';
import { jsonError, jsonOk, parseJsonBody, zodFieldErrors } from '@/lib/http';

const protectedPostSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(500),
});

export async function GET() {
  const identity = await getCurrentUser();
  if (!identity) {
    return jsonError(401, 'Unauthorized');
  }

  const profile = await getLiveProfile(identity);
  return jsonOk({
    message: 'This is a protected API route',
    userId: identity.clerkId,
    user: {
      id: identity.id,
      name: profile?.name ?? identity.name,
      email: profile?.email ?? null,
    },
  });
}

export async function POST(request: Request) {
  const identity = await getCurrentUser();
  if (!identity) {
    return jsonError(401, 'Unauthorized');
  }

  const body = await parseJsonBody(request);
  if (!body.ok) {
    return body.response;
  }

  const parsed = protectedPostSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(400, 'Invalid request body', zodFieldErrors(parsed.error));
  }

  return jsonOk({
    message: 'Data received from protected route',
    userId: identity.clerkId,
    data: { message: parsed.data.message },
  });
}
