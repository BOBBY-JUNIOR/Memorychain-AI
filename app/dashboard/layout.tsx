'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Brain, MessageSquare, Grid3x3, BarChart2, User, ExternalLink, Zap } from 'lucide-react'
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit'

const NAV = [
  { href: '/dashboard', icon: MessageSquare, label: 'Chat' },
  { href: '/dashboard/explorer', icon: Grid3x3, label: 'Explorer' },
  { href: '/dashboard/analytics', icon: BarChart2, label: 'Analytics' },
  { href: '/dashboard/profile', icon: User, label: 'Profile' },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const account = useCurrentAccount()

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-16 md:w-56 flex-shrink-0 glass border-r border-border flex flex-col py-4 fixed h-full z-50">
        {/* Logo */}
        <div className="px-3 md:px-4 mb-8">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="hidden md:block font-bold chain-text text-sm" style={{ fontFamily: 'Syne, sans-serif' }}>
              MemoryChain
            </span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 space-y-1">
          {NAV.map(({ href, icon: Icon, label }) => {
            const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                  active
                    ? 'bg-chain-500/15 text-chain-400'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="hidden md:block text-sm font-medium">{label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Wallet + Tatum badge */}
        <div className="px-2 space-y-3">
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-chain-500/10 text-chain-400 text-xs">
            <Zap className="w-3 h-3" />
            <span className="mono">Tatum RPC</span>
          </div>
          <div className="px-1">
            <ConnectButton />
          </div>
          {account && (
            <div className="hidden md:block px-3 py-2 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mono truncate">
                {account.address.slice(0, 8)}...{account.address.slice(-6)}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-16 md:ml-56 overflow-hidden">
        {children}
      </main>
    </div>
  )
}
