'use client'

import { useState, useEffect } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { Grid3x3, Search, Shield, Link2, ExternalLink, Filter, RefreshCw } from 'lucide-react'

const CATEGORIES = ['all', 'personal', 'projects', 'preferences', 'facts', 'goals', 'general']

const CATEGORY_COLORS: Record<string, string> = {
  personal: 'border-rose-500/30 bg-rose-500/5',
  projects: 'border-chain-500/30 bg-chain-500/5',
  preferences: 'border-amber-500/30 bg-amber-500/5',
  facts: 'border-emerald-500/30 bg-emerald-500/5',
  goals: 'border-violet-500/30 bg-violet-500/5',
  general: 'border-border bg-card/50',
}
const CATEGORY_TEXT: Record<string, string> = {
  personal: 'text-rose-400',
  projects: 'text-chain-400',
  preferences: 'text-amber-400',
  facts: 'text-emerald-400',
  goals: 'text-violet-400',
  general: 'text-muted-foreground',
}

interface Memory {
  id: string
  content: string
  category: string
  importanceScore: number
  walrusBlobId?: string
  suiObjectId?: string
  suiTxDigest?: string
  ownerWallet?: string
  verified: boolean
  createdAt: string
}

export default function ExplorerPage() {
  const account = useCurrentAccount()
  const [memories, setMemories] = useState<Memory[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchMemories = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '12' })
      if (account?.address) params.set('wallet', account.address)
      if (category !== 'all') params.set('category', category)

      let url = `/api/memory/list?${params}`
      let data

      if (search.trim()) {
        const sParams = new URLSearchParams({ q: search.trim(), limit: '12' })
        if (account?.address) sParams.set('wallet', account.address)
        const res = await fetch(`/api/memory/search?${sParams}`)
        data = await res.json()
        if (data.success) {
          setMemories(data.results || [])
          setTotal(data.results?.length || 0)
          setPages(1)
        }
      } else {
        const res = await fetch(url)
        data = await res.json()
        if (data.success) {
          setMemories(data.items || [])
          setTotal(data.total || 0)
          setPages(data.pages || 1)
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchMemories() }, [account?.address, category, page])
  useEffect(() => {
    const t = setTimeout(() => { if (search !== undefined) fetchMemories() }, 400)
    return () => clearTimeout(t)
  }, [search])

  return (
    <div className="h-screen overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 glass border-b border-border px-6 py-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Grid3x3 className="w-5 h-5 text-chain-400" />
            <div>
              <h1 className="font-semibold text-sm">Memory Explorer</h1>
              <p className="text-xs text-muted-foreground">{total} memories stored</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Semantic search..."
                className="glass pl-9 pr-4 py-2 text-xs rounded-lg outline-none focus:border-chain-500/50 w-48 placeholder:text-muted-foreground"
              />
            </div>
            <button onClick={fetchMemories} className="p-2 glass rounded-lg text-muted-foreground hover:text-foreground transition-colors">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Category filter */}
        <div className="flex gap-2 mt-3 flex-wrap">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => { setCategory(c); setPage(1) }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                category === c
                  ? 'bg-chain-500/20 text-chain-400 border border-chain-500/40'
                  : 'glass text-muted-foreground hover:text-foreground'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="p-6">
        {loading && memories.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="memory-card h-36 animate-pulse bg-muted/20" />
            ))}
          </div>
        ) : memories.length === 0 ? (
          <div className="text-center py-20">
            <Grid3x3 className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-30" />
            <p className="text-muted-foreground">No memories found</p>
            <p className="text-sm text-muted-foreground mt-1">Start chatting to create memories</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {memories.map((mem) => (
              <div key={mem.id} className={`rounded-xl p-4 border transition-all duration-300 hover:scale-[1.01] ${CATEGORY_COLORS[mem.category] || CATEGORY_COLORS.general}`}>
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-xs mono font-semibold ${CATEGORY_TEXT[mem.category] || 'text-muted-foreground'}`}>
                    #{mem.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {mem.walrusBlobId && (
                      <span title="Stored on Walrus" className="w-5 h-5 rounded-full bg-purple-500/20 flex items-center justify-center">
                        <Shield className="w-2.5 h-2.5 text-purple-400" />
                      </span>
                    )}
                    {mem.suiObjectId && (
                      <span title="Registered on Sui" className="w-5 h-5 rounded-full bg-chain-500/20 flex items-center justify-center">
                        <Link2 className="w-2.5 h-2.5 text-chain-400" />
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-foreground">{mem.content}</p>

                <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-1 w-16 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-chain-400"
                        style={{ width: `${mem.importanceScore * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground mono">{Math.round(mem.importanceScore * 100)}%</span>
                  </div>
                  <span className="text-xs text-muted-foreground mono">
                    {new Date(mem.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {mem.suiTxDigest && (
                  <a
                    href={`https://suiscan.xyz/tx/${mem.suiTxDigest}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-chain-400/70 hover:text-chain-400 mt-2 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    View on Sui
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            {[...Array(pages)].map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i + 1)}
                className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                  page === i + 1 ? 'bg-chain-500/20 text-chain-400' : 'glass text-muted-foreground hover:text-foreground'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
