'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { 
  FileText, 
  Workflow, 
  Mail, 
  MessageSquare, 
  LogOut,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const navigation = [
  { name: 'Forms', href: '/dashboard/forms', icon: FileText },
  { name: 'Automations', href: '/dashboard/automations', icon: Workflow },
  { name: 'Email Templates', href: '/dashboard/email-templates-main', icon: Mail },
  { name: 'SMS Templates', href: '/dashboard/sms-templates', icon: MessageSquare },
]

interface SidebarProps {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  mobile?: boolean
}

export default function Sidebar({ sidebarOpen, setSidebarOpen, mobile = false }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleSignOut = async () => {
    try {
      console.log('Sign out clicked')
      router.push('/auth/login')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  // Mobile sidebar
  if (mobile) {
    return (
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black/50" 
          onClick={() => setSidebarOpen(false)} 
        />
        
        {/* Sidebar panel */}
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white border-r shadow-xl">
          {/* Header */}
          <div className="flex h-16 items-center justify-between px-4 border-b bg-white">
            <h1 className="text-xl font-bold text-gray-900">Automation Hub</h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(false)}
              className="h-8 w-8 hover:bg-gray-100"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close sidebar</span>
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-4">
            {navigation.map((item) => {
              const isActive = pathname.startsWith(item.href)
              return (
                <Button
                  key={item.name}
                  asChild
                  variant="ghost"
                  className={`w-full justify-start ${
                    isActive 
                      ? 'bg-blue-50 text-blue-700 hover:bg-blue-100' 
                      : 'text-gray-900 hover:bg-gray-100'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Link href={item.href}>
                    <item.icon className="mr-3 h-4 w-4" />
                    {item.name}
                  </Link>
                </Button>
              )
            })}
          </nav>

          {/* User actions */}
          <div className="border-t bg-gray-50 p-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start hover:bg-gray-100 text-gray-900">
                  <LogOut className="mr-3 h-4 w-4" />
                  Account
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="hover:bg-gray-50">
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="hover:bg-gray-50">
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="hover:bg-gray-50 text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    )
  }

  // Desktop sidebar
  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
      <div className="flex flex-col flex-grow bg-white border-r shadow-sm">
        {/* Logo/Brand */}
        <div className="flex h-16 items-center px-4 border-b bg-white">
          <h1 className="text-xl font-bold text-gray-900">Automation Hub</h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4"> 
          {navigation.map((item) => {
            const isActive = pathname.startsWith(item.href)
            return (
              <Button
                key={item.name}
                asChild
                variant="ghost"
                className={`w-full justify-start ${
                  isActive 
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100' 
                    : 'text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Link href={item.href}>
                  <item.icon className="mr-3 h-4 w-4" />
                  {item.name}
                </Link>
              </Button>
            )
          })}
        </nav>

        {/* User actions */}
        <div className="border-t bg-gray-50 p-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start hover:bg-gray-100 text-gray-900">
                <LogOut className="mr-3 h-4 w-4" />
                Account
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-white">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="hover:bg-gray-50">
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="hover:bg-gray-50">
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="hover:bg-gray-50 text-red-600">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  )
}