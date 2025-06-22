import { NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'

export async function GET() {
  const { userId } = await auth()
  const user = await currentUser()

  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  return NextResponse.json({
    message: 'This is a protected API route',
    userId,
    user: {
      id: user?.id,
      firstName: user?.firstName,
      lastName: user?.lastName,
      email: user?.emailAddresses[0]?.emailAddress,
    }
  })
}

export async function POST(request: Request) {
  const { userId } = await auth()
  const user = await currentUser()

  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  const body = await request.json()

  return NextResponse.json({
    message: 'Data received from protected route',
    userId,
    user: {
      id: user?.id,
      firstName: user?.firstName,
      lastName: user?.lastName,
    },
    data: body
  })
} 