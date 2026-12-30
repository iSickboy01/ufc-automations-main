// components/dashboard/header.tsx
"use client"

import { useState } from "react"
import { Bell, Search, Settings, User, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface DashboardHeaderProps {
  onMobileMenuToggle?: () => void
  title?: string
}

export default function DashboardHeader({ 
  onMobileMenuToggle, 
  title = "Dashboard" 
}: DashboardHeaderProps) {
  const [searchQuery, setSearchQuery] = useState("")

  // Mock notification count - you can replace with real data
  const notificationCount = 3

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-white shadow-sm px-4 md:px-6">
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMobileMenuToggle}
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Toggle navigation menu</span>
      </Button>

      {/* Page title */}
      <div className="flex-1">
        <h1 className="text-lg font-semibold text-gray-900 md:text-2xl">{title}</h1>
      </div>

      {/* Search bar - hidden on mobile */}
      <div className="hidden md:flex md:w-auto md:flex-1 md:max-w-sm">
        <div className="relative w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-800" />
          <Input
            type="search"
            placeholder="Search workflows, forms..."
            className="pl-8 bg-gray-50 border-gray-200 focus:bg-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Header actions */}
      <div className="flex items-center gap-2">
        {/* Search button for mobile */}
        <Button variant="ghost" size="icon" className="md:hidden hover:bg-gray-100">
          <Search className="h-5 w-5 text-gray-800" />
          <span className="sr-only">Search</span>
        </Button>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative hover:bg-gray-100">
              <Bell className="h-5 w-5 text-gray-800" />
              {notificationCount > 0 && (
                <Badge 
                  className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs bg-red-500 text-white"
                >
                  {notificationCount}
                </Badge>
              )}
              <span className="sr-only">View notifications</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-white">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="hover:bg-gray-50">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-gray-900">Workflow &quot;Welcome Email&quot; completed</p>
                <p className="text-xs text-gray-500">2 minutes ago</p>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-gray-900">New form submission received</p>
                <p className="text-xs text-gray-500">5 minutes ago</p>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50">
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-gray-900">Email template &quot;Newsletter&quot; updated</p>
                <p className="text-xs text-gray-500">1 hour ago</p>
              </div>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-center hover:bg-gray-50">
              <span className="text-sm text-blue-600 font-medium">View all notifications</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Settings */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="hover:bg-gray-100">
              <Settings className="h-5 w-5 text-gray-800" />
              <span className="sr-only">Settings</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-white">
            <DropdownMenuLabel>Settings</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>Account Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>API Keys</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>Integration Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>Help & Support</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="hover:bg-gray-100">
              <User className="h-5 w-5 text-gray-800" />
              <span className="sr-only">User menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-white">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>Billing</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-gray-50">
              <span>Team</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="hover:bg-gray-50 text-red-600">
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
