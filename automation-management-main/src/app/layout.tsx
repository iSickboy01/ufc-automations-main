import { Inter } from 'next/font/google'
import "./globals.css"
import Navigation from '@/components/nav-main/nav' 

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Automation Hub',
  description: 'Automation management dashboard',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-white text-gray-900`}>
        <Navigation />
        {children}
      </body>
    </html>
  )
}