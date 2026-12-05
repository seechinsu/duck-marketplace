import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ShoppingBag as ShoppingBagIcon } from 'lucide-react';
import { getCurrentUser, getLiveProfile } from '@/lib/auth/identity';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) notFound();
  // Profile edits may not have reached the stored snapshot (webhooks are optional), so read Clerk.
  const profile = await getLiveProfile(user);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">🦆 Duck Marketplace</h1>
            </div>

            <nav className="flex items-center space-x-4">
              <Link
                href="/"
                className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Home
              </Link>
              <Link
                href="/products"
                className="flex items-center rounded-lg bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="rounded-lg bg-primary-100 p-2">
                  <ShoppingBagIcon className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">Buy & Sell</h3>
                  <p className="text-gray-600">Browse and list products</p>
                </div>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg bg-white shadow-sm">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="mb-4 text-lg font-medium text-gray-900">Welcome to your Dashboard</h2>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {/* User Info Card */}
              <div className="rounded-lg bg-gray-50 p-6">
                <h3 className="mb-4 text-lg font-medium text-gray-900">Your Profile</h3>
                <div className="space-y-3">
                  {profile ? (
                    <>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Name</p>
                        <p className="text-sm text-gray-900">{profile.name ?? 'Not set'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-500">Email</p>
                        <p className="text-sm text-gray-900">{profile.email ?? 'Not set'}</p>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-gray-500">Profile unavailable</p>
                  )}
                  <div>
                    <p className="text-sm font-medium text-gray-500">User ID</p>
                    <p className="font-mono text-sm text-gray-900">{user.clerkId}</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="rounded-lg bg-blue-50 p-6">
                <h3 className="mb-4 text-lg font-medium text-blue-900">Quick Actions</h3>
                <div className="space-y-3">
                  <Link
                    href="/products"
                    className="flex items-center rounded-lg bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="rounded-lg bg-primary-100 p-2">
                      <ShoppingBagIcon className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">Browse Products</h3>
                      <p className="text-gray-600">Explore available items</p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    disabled
                    className="block w-full cursor-not-allowed rounded-md border border-gray-300 bg-gray-100 px-4 py-2 text-center text-sm font-medium text-gray-500"
                  >
                    View Orders (Coming soon)
                  </button>
                  <Link
                    href="/user-profile"
                    className="block w-full rounded-md border border-blue-600 bg-white px-4 py-2 text-center text-sm font-medium text-blue-600 hover:bg-gray-50"
                  >
                    Manage Profile
                  </Link>
                </div>
              </div>

              {/* Stats Card */}
              <div className="rounded-lg bg-green-50 p-6">
                <h3 className="mb-4 text-lg font-medium text-green-900">Your Stats</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Orders</span>
                    <span className="text-sm font-medium text-green-900">0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Wishlist Items</span>
                    <span className="text-sm font-medium text-green-900">0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-green-600">Reviews</span>
                    <span className="text-sm font-medium text-green-900">0</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="mt-8">
              <h3 className="mb-4 text-lg font-medium text-gray-900">Recent Activity</h3>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-center text-sm text-gray-500">
                  No recent activity. Start shopping to see your activity here!
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
