'use client';

import { useAuth, useUser } from '@clerk/nextjs';
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import Link from 'next/link';

export default function AuthStatus() {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();

  if (!isLoaded) {
    return (
      <div className="flex items-center space-x-4">
        <div className="h-8 w-20 animate-pulse rounded-sm bg-gray-200"></div>
      </div>
    );
  }

  if (isSignedIn) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <span className="hidden max-w-48 truncate text-sm text-gray-700 sm:block">
          Welcome, {user?.username || user?.firstName || user?.emailAddresses[0]?.emailAddress}
        </span>
        <Link
          href="/user-profile"
          className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          Profile
        </Link>
        <Link
          href="/dashboard"
          className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
        >
          Dashboard
        </Link>
        <UserButton />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
      <SignInButton mode="modal">
        <button className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900">
          Sign In
        </button>
      </SignInButton>
      <SignUpButton mode="modal">
        <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Sign Up
        </button>
      </SignUpButton>
    </div>
  );
}
