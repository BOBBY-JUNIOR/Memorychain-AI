'use client'

import { useState, useEffect } from 'react'
import { useCurrentAccount, useDisconnectWallet } from '@mysten/dapp-kit'
import { ConnectButton } from '@mysten/dapp-kit'
import { User, Shield, Link2, Brain, Copy, CheckCheck, ExternalLink, LogOut, Zap } from 'lucide-react'

export default function ProfilePage() {
  const account = useCurrentAccount()
  const { mutate: disconnect } = useDisconnectWallet()
  const [copied, setCopied] = useState(false)
  const [stats, setStats] = useState({ total: 0, onWalrus: 0, onChain: 0 })
  const [suiBalance, setSuiBalance] = useState<string | null>(null)

  useEffect(() => {
    if (!account?.address) return

    // Fetch stats
    fetch(`/api/memory/list?wallet=${account.address}&limit=1`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setStats((s) => ({ ...s, total: d.total }))
      }).catch(() => {})

    fetch(`/api/memory/list?wallet=${account.address}&limit=50`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setStats({
            total: d.total,
            onWalrus: d.items.filter((m: any) => m.walrusBlobId).length,
            onChain: d.items.filter((m: any) => m.suiObjectId).length,
          })
        }
      }).catch(() => {})
  }, [account?.address])

  const copyAddress = () => {
    if (!account?.address) return
    navigator.clipboard.writeText(account.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!account) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
          <User className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">Connect Your Wallet</h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            Connect a Sui wallet to link your memories on-chain and access your full profile.
          </p>
        </div>
        <ConnectButton />
      </div>
    )
  }

  return (
    <div className="h-screen overflow-y-auto">
      <div className="px-6 py-6 space-y-6 max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <User className="w-5 h-5 text-chain-400" />
          <div>
            <h1 className="font-semibold text-sm">Profile</h1>
            <p className="text-xs text-muted-foreground">Wallet & memory overview</p>
          </div>
        </div>

        {/* Wallet card */}
        <div className="memory-card space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-semibold">Sui Wallet</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs text-emerald-400">Connected</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => disconnect()}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-rose-400 transition-colors glass px-3 py-1.5 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              Disconnect
            </button>
          </div>

          <div className="p-3 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground mb-1">Wallet Address</p>
            <div className="flex items-center gap-2">
              <p className="text-sm mono truncate flex-1">{account.address}</p>
              <button onClick={copyAddress} className="text-muted-foreground hover:text-chain-400 transition-colors">
                {copied ? <CheckCheck className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <a
                href={`https://suiscan.xyz/account/${account.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-chain-400 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Memories', value: stats.total, icon: Brain, color: 'text-chain-400' },
            { label: 'On Walrus', value: stats.onWalrus, icon: Shield, color: 'text-purple-400' },
            { label: 'On-Chain', value: stats.onChain, icon: Link2, color: 'text-chain-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="memory-card text-center">
              <Icon className={`w-5 h-5 ${color} mx-auto mb-2`} />
              <p className="text-2xl font-bold mono">{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Infrastructure */}
        <div className="memory-card space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Zap className="w-4 h-4 text-chain-400" />
            Infrastructure
          </h3>
          {[
            {
              label: 'Tatum RPC',
              value: `sui-${process.env.NEXT_PUBLIC_SUI_NETWORK || 'mainnet'}.gateway.tatum.io`,
              status: 'Active',
              color: 'text-emerald-400',
            },
            {
              label: 'Walrus Storage',
              value: process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR_URL || 'aggregator.walrus.space',
              status: 'Active',
              color: 'text-emerald-400',
            },
            {
              label: 'Network',
              value: (process.env.NEXT_PUBLIC_SUI_NETWORK || 'mainnet').toUpperCase(),
              status: '●',
              color: 'text-chain-400',
            },
          ].map(({ label, value, status, color }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
              <div>
                <p className="text-xs font-medium">{label}</p>
                <p className="text-xs text-muted-foreground mono">{value}</p>
              </div>
              <span className={`text-xs ${color} mono`}>{status}</span>
            </div>
          ))}
        </div>

        {/* Links */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'View on SuiScan', href: `https://suiscan.xyz/account/${account.address}` },
            { label: 'Tatum Dashboard', href: 'https://dashboard.tatum.io' },
            { label: 'Walrus Docs', href: 'https://docs.wal.app' },
            { label: 'Sui Explorer', href: 'https://explorer.sui.io' },
          ].map(({ label, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="memory-card flex items-center justify-between text-sm text-muted-foreground hover:text-chain-400 transition-colors"
            >
              {label}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
