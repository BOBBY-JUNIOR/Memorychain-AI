'use client'

import { useState, useEffect } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { BarChart2, TrendingUp, Shield, Link2, Brain, Zap } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts'

const COLORS = ['#2aa5ff', '#8b5cf6', '#34d399', '#fbbf24', '#fb7185', '#60a5fa']

interface Stats {
  total: number
  onChain: number
  onWalrus: number
  byCategory: Array<{ category: string; _count: number }>
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="glass rounded-lg px-3 py-2 text-xs">
        <p className="text-muted-foreground">{label}</p>
        <p className="text-chain-400 font-semibold">{payload[0].value} memories</p>
      </div>
    )
  }
  return null
}

export default function AnalyticsPage() {
  const account = useCurrentAccount()
  const [stats, setStats] = useState<Stats | null>(null)
  const [suiInfo, setSuiInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [listRes, suiRes] = await Promise.all([
          fetch(`/api/memory/list?limit=50${account?.address ? `&wallet=${account.address}` : ''}`),
          fetch('/api/sui-info'),
        ])
        const listData = await listRes.json()
        const suiData = await suiRes.json()

        if (listData.success) {
          const byCategory = listData.items.reduce((acc: any, m: any) => {
            acc[m.category] = (acc[m.category] || 0) + 1
            return acc
          }, {})
          setStats({
            total: listData.total,
            onChain: listData.items.filter((m: any) => m.suiObjectId).length,
            onWalrus: listData.items.filter((m: any) => m.walrusBlobId).length,
            byCategory: Object.entries(byCategory).map(([category, count]) => ({
              category,
              _count: count as number,
            })),
          })
        }

        if (suiData.success) setSuiInfo(suiData.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [account?.address])

  const pieData = stats?.byCategory.map((c) => ({
    name: c.category,
    value: c._count,
  })) || []

  const barData = stats?.byCategory.map((c) => ({
    name: c.category,
    count: c._count,
  })) || []

  const radarData = stats?.byCategory.map((c) => ({
    subject: c.category,
    A: c._count,
    fullMark: Math.max(...(stats?.byCategory.map(b => b._count) || [1])),
  })) || []

  return (
    <div className="h-screen overflow-y-auto">
      <div className="px-6 py-6 space-y-6 max-w-5xl">
        {/* Header */}
        <div className="flex items-center gap-3">
          <BarChart2 className="w-5 h-5 text-chain-400" />
          <div>
            <h1 className="font-semibold text-sm">Analytics</h1>
            <p className="text-xs text-muted-foreground">Memory chain insights</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Memories', value: stats?.total || 0, icon: Brain, color: 'text-chain-400' },
            { label: 'On Walrus', value: stats?.onWalrus || 0, icon: Shield, color: 'text-purple-400' },
            { label: 'On Sui Chain', value: stats?.onChain || 0, icon: Link2, color: 'text-chain-400' },
            { label: 'Categories', value: stats?.byCategory.length || 0, icon: TrendingUp, color: 'text-emerald-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="memory-card">
              <div className="flex items-start justify-between mb-3">
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <p className="text-2xl font-bold mono">{loading ? '—' : value}</p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          ))}
        </div>

        {/* Tatum RPC info */}
        {suiInfo && (
          <div className="memory-card">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-chain-400" />
              <span className="text-sm font-semibold">Tatum RPC — Live Status</span>
              <span className="ml-auto text-xs glass px-2 py-0.5 rounded-full text-emerald-400 flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Connected
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Network', value: suiInfo.network },
                { label: 'Chain ID', value: suiInfo.chainId },
                { label: 'Latest Checkpoint', value: suiInfo.latestCheckpoint?.slice(0, 10) + '...' },
                { label: 'Powered By', value: suiInfo.poweredBy },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm mono font-medium mt-0.5 truncate">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar */}
          <div className="memory-card">
            <h3 className="text-sm font-semibold mb-4">Memories by Category</h3>
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={barData} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(210,15%,55%)' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'hsl(210,15%,55%)' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill="hsl(217,100%,60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-44 flex items-center justify-center text-muted-foreground text-sm">
                No data yet
              </div>
            )}
          </div>

          {/* Pie */}
          <div className="memory-card">
            <h3 className="text-sm font-semibold mb-4">Distribution</h3>
            {pieData.length > 0 ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="60%" height={180}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                      paddingAngle={3} dataKey="value">
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5">
                  {pieData.map((entry, i) => (
                    <div key={entry.name} className="flex items-center gap-2 text-xs">
                      <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-muted-foreground capitalize">{entry.name}</span>
                      <span className="mono ml-auto">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center text-muted-foreground text-sm">
                No data yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
