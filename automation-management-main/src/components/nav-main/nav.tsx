'use client'

import { useRouter } from 'next/navigation'

export default function Navigation() {
  const router = useRouter()

  const handleNavigation = (path: string) => {
    router.push(path)
  }

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <button
              onClick={() => handleNavigation('/')}
              className="text-xl font-bold text-gray-600 hover:text-blue-600 transition-colors"
            >
              Automation Hub
            </button>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => handleNavigation('/dashboard')}
              className="text-gray-600 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Dashboard
            </button>
            <button
              onClick={() => handleNavigation('/auth/login')}
              className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Login
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}