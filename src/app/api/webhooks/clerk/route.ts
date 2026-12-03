import { verifyWebhook, type WebhookEvent } from '@clerk/nextjs/webhooks';
import type { NextRequest } from 'next/server';
import { env } from '@/env';
import { prisma } from '@/lib/db';
import { clerkProfile } from '@/lib/auth/identity';

export async function POST(request: NextRequest) {
  const signingSecret = env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!signingSecret) throw new Error('CLERK_WEBHOOK_SIGNING_SECRET is not configured');

  let event: WebhookEvent;
  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch {
    return new Response('Invalid Clerk webhook', { status: 400 });
  }

  if (event.type === 'user.created' || event.type === 'user.updated') {
    const data = event.data;
    const clerkId = data.id;
    const clerkUpdatedAt = new Date(data.updated_at);
    const profile = clerkProfile({
      firstName: data.first_name,
      lastName: data.last_name,
      email:
        data.email_addresses.find(({ id }) => id === data.primary_email_address_id)
          ?.email_address ?? null,
      avatar: data.image_url,
      role: data.public_metadata.role,
    });

    // Insert by Clerk ID, or apply only a newer snapshot to an existing active row.
    await prisma.$transaction([
      prisma.user.createMany({
        data: { clerkId, ...profile, clerkUpdatedAt },
        skipDuplicates: true,
      }),
      prisma.user.updateMany({
        where: {
          clerkId,
          deletedAt: null,
          OR: [{ clerkUpdatedAt: null }, { clerkUpdatedAt: { lt: clerkUpdatedAt } }],
        },
        data: { ...profile, clerkUpdatedAt },
      }),
    ]);
  } else if (event.type === 'user.deleted') {
    const clerkId = event.data.id;
    if (!clerkId) return new Response('Missing Clerk user ID', { status: 400 });

    const deletedAt = new Date();
    // Keep existing foreign keys intact. Tombstone even unknown IDs so a late create can't revive them.
    await prisma.$transaction([
      prisma.user.createMany({ data: { clerkId, deletedAt }, skipDuplicates: true }),
      prisma.user.updateMany({
        where: { clerkId, deletedAt: null },
        data: { deletedAt, role: 'USER' },
      }),
    ]);
  }

  return new Response(null, { status: 204 });
}
