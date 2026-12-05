import { type NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.get('ready') === '1') {
    try {
      const { prisma } = await import('@/lib/db');
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      return NextResponse.json({ status: 'unavailable' }, { status: 503 });
    }
  }

  return NextResponse.json({ status: 'ok' });
}
