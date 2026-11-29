import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ShoppingBag as ShoppingBagIcon } from 'lucide-react'

export default async function DashboardPage() {
  const { userId } = await auth()
  const user = await currentUser()

  if (!userId) {
    redirect('/sign-in')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-xs border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">🦆 Duck Marketplace</h1>
            </div>
            
            <nav className="flex items-center space-x-4">
              <Link 
                href="/" 
                className="text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Home
              </Link>
              <Link
                href="/products"
                className="flex items-center p-4 bg-white rounded-lg shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="p-2 bg-primary-100 rounded-lg">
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white shadow-sm rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Welcome to your Dashboard</h2>
            
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {/* User Info Card */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Your Profile</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Name</p>
                    <p className="text-sm text-gray-900">
                      {user?.firstName} {user?.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Email</p>
                    <p className="text-sm text-gray-900">
                      {user?.emailAddresses[0]?.emailAddress}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">User ID</p>
                    <p className="text-sm text-gray-900 font-mono">{userId}</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="bg-blue-50 rounded-lg p-6">
                <h3 className="text-lg font-medium text-blue-900 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <Link
                    href="/products"
                    className="flex items-center p-4 bg-white rounded-lg shadow-xs hover:shadow-md transition-shadow"
                  >
                    <div className="p-2 bg-primary-100 rounded-lg">
                      <ShoppingBagIcon className="h-6 w-6 text-primary-600" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">Browse Products</h3>
                      <p className="text-gray-600">Explore available items</p>
                    </div>
                  </Link>
                  <button className="block w-full text-center bg-white hover:bg-gray-50 text-blue-600 border border-blue-600 px-4 py-2 rounded-md text-sm font-medium">
                    View Orders
                  </button>
                  <button className="block w-full text-center bg-white hover:bg-gray-50 text-blue-600 border border-blue-600 px-4 py-2 rounded-md text-sm font-medium">
                    Manage Profile
                  </button>
                </div>
              </div>

              {/* Stats Card */}
              <div className="bg-green-50 rounded-lg p-6">
                <h3 className="text-lg font-medium text-green-900 mb-4">Your Stats</h3>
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
              <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500 text-center">
                  No recent activity. Start shopping to see your activity here!
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
} 