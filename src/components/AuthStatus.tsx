'use client'

import { useAuth, useUser } from '@clerk/nextjs'
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs'
import Link from 'next/link'

export default function AuthStatus() {
  const { isSignedIn, isLoaded } = useAuth()
  const { user } = useUser()

  if (!isLoaded) {
    return (
      <div className="flex items-center space-x-4">
        <div className="animate-pulse bg-gray-200 h-8 w-20 rounded-sm"></div>
      </div>
    )
  }

  if (isSignedIn) {
    return (
      <div className="flex items-center space-x-4">
        <span className="text-sm text-gray-700">
          Welcome,{' '}
          {user?.username ||
            user?.firstName ||
            user?.emailAddresses[0]?.emailAddress}
        </span>
        <Link
          href="/user-profile"
          className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
        >
          Profile
        </Link>
        <Link 
          href="/dashboard" 
          className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
        >
          Dashboard
        </Link>
        <UserButton afterSignOutUrl="/" />
      </div>
    )
  }

  return (
    <div className="flex items-center space-x-4">
      <SignInButton mode="modal">
        <button className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">
          Sign In
        </button>
      </SignInButton>
      <SignUpButton mode="modal">
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium">
          Sign Up
        </button>
      </SignUpButton>
    </div>
  )
} 