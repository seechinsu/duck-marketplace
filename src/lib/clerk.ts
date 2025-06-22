import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

export async function requireAuth() {
  const { userId } = await auth()
  
  if (!userId) {
    redirect('/sign-in')
  }
  
  return userId
}

export async function getCurrentUser() {
  const user = await currentUser()
  return user
}

export async function getAuthStatus() {
  const { userId } = await auth()
  const user = await currentUser()
  
  return {
    isAuthenticated: !!userId,
    userId,
    user
  }
} 