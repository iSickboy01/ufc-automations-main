'use client'

import { useRouter } from 'next/navigation'
import { FileText, Workflow, Mail, MessageSquare } from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()

  const stats = [
    { name: 'Active Forms', value: '12', icon: FileText, href: '/dashboard/forms' },
    { name: 'Automations', value: '8', icon: Workflow, href: '/dashboard/automations' },
    { name: 'Email Templates', value: '24', icon: Mail, href: '/dashboard/email-templates-main' },
    { name: 'SMS Templates', value: '16', icon: MessageSquare, href: '/dashboard/sms-templates' },
  ]

  const handleNavigation = (href: string) => {
    router.push(href)
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Overview of your automation hub</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.name}
            onClick={() => handleNavigation(stat.href)}
            className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <stat.icon className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Contact Form submitted</p>
                <p className="text-sm text-gray-500">2 minutes ago</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Email automation triggered</p>
                <p className="text-sm text-gray-500">15 minutes ago</p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">New template created</p>
                <p className="text-sm text-gray-500">1 hour ago</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleNavigation('/dashboard/forms')}
              className="block w-full text-left px-4 py-3 bg-blue-100 !text-gray-900 font-semibold rounded-md hover:bg-blue-200 transition-colors border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Create New Form
            </button>
            <button
              type="button"
              onClick={() => handleNavigation('/dashboard/automations')}
              className="block w-full text-left px-4 py-3 bg-green-100 !text-gray-900 font-semibold rounded-md hover:bg-green-200 transition-colors border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              Build Automation
            </button>
            <button
              type="button"
              onClick={() => handleNavigation('/dashboard/email-templates-main')}
              className="block w-full text-left px-4 py-3 bg-purple-100 !text-gray-900 font-semibold rounded-md hover:bg-purple-200 transition-colors border border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              Design Email Template
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}