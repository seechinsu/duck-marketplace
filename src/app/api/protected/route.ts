import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { getCurrentUser } from '@/lib/auth/identity';

export async function GET() {
  const identity = await getCurrentUser();
  if (!identity) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await currentUser();
  return NextResponse.json({
    message: 'This is a protected API route',
    userId: identity.clerkId,
    user: {
      id: user?.id,
      firstName: user?.firstName,
      lastName: user?.lastName,
      email: identity.email,
    },
  });
}

export async function POST(request: Request) {
  const identity = await getCurrentUser();
  if (!identity) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const user = await currentUser();

  return NextResponse.json({
    message: 'Data received from protected route',
    userId: identity.clerkId,
    user: {
      id: user?.id,
      firstName: user?.firstName,
      lastName: user?.lastName,
    },
    data: body,
  });
}
