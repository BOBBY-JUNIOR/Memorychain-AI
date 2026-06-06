'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { Brain, Send, Sparkles, Shield, Link2, X, ChevronRight, Cpu } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  id: string
}

interface RecentMemory {
  id: string
  content: string
  category: string
  importanceScore: number
  walrusBlobId?: string
  createdAt: string
}

const CATEGORY_COLORS: Record<string, string> = {
  personal: 'text-rose-400',
  projects: 'text-chain-400',
  preferences: 'text-amber-400',
  facts: 'text-emerald-400',
  goals: 'text-violet-400',
  general: 'text-muted-foreground',
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3">
      <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
        <Brain className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="glass rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-chain-400 typing-dot" />
          <div className="w-1.5 h-1.5 rounded-full bg-chain-400 typing-dot" />
          <div className="w-1.5 h-1.5 rounded-full bg-chain-400 typing-dot" />
        </div>
      </div>
    </div>
  )
}

function MemorySavedToast({ memory, onClose }: { memory: RecentMemory; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className="fixed bottom-6 right-6 z-50 glass rounded-xl p-4 max-w-sm message-in glow-blue">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center bg-chain-500/20">
          <Shield className="w-4 h-4 text-chain-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-chain-400 mb-0.5">Memory Saved to Walrus + Sui</p>
          <p className="text-xs text-muted-foreground line-clamp-2">{memory.content}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`text-xs mono ${CATEGORY_COLORS[memory.category] || 'text-muted-foreground'}`}>
              #{memory.category}
            </span>
            <span className="text-xs text-muted-foreground">
              {Math.round(memory.importanceScore * 100)}% importance
            </span>
          </div>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const account = useCurrentAccount()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [recentMemories, setRecentMemories] = useState<RecentMemory[]>([])
  const [savedToast, setSavedToast] = useState<RecentMemory | null>(null)
  const [memoryCount, setMemoryCount] = useState(0)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const pollingRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Poll for new memories
  const fetchMemories = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '8' })
      if (account?.address) params.set('wallet', account.address)
      const res = await fetch(`/api/memory/list?${params}`)
      const data = await res.json()
      if (data.success) {
        const newTotal = data.total
        if (newTotal > memoryCount && memoryCount > 0) {
          // A new memory was saved
          setSavedToast(data.items[0])
        }
        setMemoryCount(newTotal)
        setRecentMemories(data.items)
      }
    } catch {}
  }, [account?.address, memoryCount])

  useEffect(() => {
    fetchMemories()
    pollingRef.current = setInterval(fetchMemories, 5000)
    return () => clearInterval(pollingRef.current)
  }, [fetchMemories])

  const sendMessage = async () => {
    if (!input.trim() || streaming) return
    const userMsg: Message = { role: 'user', content: input.trim(), id: Date.now().toString() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setStreaming(true)

    const assistantId = (Date.now() + 1).toString()
    setMessages((m) => [...m, { role: 'assistant', content: '', id: assistantId }])

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(({ role, content }) => ({ role, content })),
          wallet: account?.address,
        }),
      })

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (reader) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const { content } = JSON.parse(line.slice(6))
              setMessages((m) =>
                m.map((msg) =>
                  msg.id === assistantId ? { ...msg, content: msg.content + content } : msg
                )
              )
            } catch {}
          }
        }
      }
    } catch (err) {
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId ? { ...msg, content: 'Sorry, something went wrong. Please try again.' } : msg
        )
      )
    } finally {
      setStreaming(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex h-screen">
      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Cpu className="w-5 h-5 text-chain-400" />
            <div>
              <h1 className="font-semibold text-sm">AI Chat</h1>
              <p className="text-xs text-muted-foreground">
                {memoryCount > 0 ? `${memoryCount} memories active` : 'No memories yet'}
              </p>
            </div>
          </div>
          {account && (
            <div className="flex items-center gap-2 text-xs text-emerald-400 glass px-3 py-1.5 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Wallet connected
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full space-y-6 text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center glow-blue"
                style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
                <Brain className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold mb-2">Start a conversation</h2>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Tell me about your projects, goals, or anything important. I'll remember it permanently on Walrus + Sui.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {[
                  "I'm building a DeFi app on Sui",
                  "My name is Alex and I prefer dark mode",
                  "I want to learn Move programming",
                ].map((s) => (
                  <button
                    key={s}
                    onClick={() => { setInput(s); inputRef.current?.focus() }}
                    className="text-xs glass px-3 py-2 rounded-full text-muted-foreground hover:text-foreground hover:border-chain-500/30 transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 message-in ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center mt-1"
                  style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
                  <Brain className="w-3.5 h-3.5 text-white" />
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'rounded-br-sm text-white'
                    : 'glass rounded-bl-sm text-foreground'
                }`}
                style={msg.role === 'user' ? {
                  background: 'linear-gradient(135deg, hsl(217,100%,55%), hsl(260,100%,55%))'
                } : undefined}
              >
                {msg.content || (msg.role === 'assistant' && streaming ? <span className="opacity-50">▋</span> : '')}
              </div>
            </div>
          ))}

          {streaming && messages[messages.length - 1]?.role !== 'assistant' && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-border px-6 py-4">
          <div className="flex gap-3 items-end">
            <div className="flex-1 glass rounded-xl px-4 py-3 flex items-end gap-3">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message MemoryChain AI..."
                className="flex-1 bg-transparent outline-none resize-none text-sm max-h-32 leading-relaxed placeholder:text-muted-foreground"
                rows={1}
                style={{ minHeight: '20px' }}
              />
              <div className="flex items-center gap-2 text-muted-foreground">
                <Sparkles className="w-3.5 h-3.5 text-chain-400" />
                <span className="text-xs hidden sm:block">memories active</span>
              </div>
            </div>
            <button
              onClick={sendMessage}
              disabled={!input.trim() || streaming}
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105"
              style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Press Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* Memory panel */}
      <div className="w-72 hidden lg:flex flex-col border-l border-border">
        <div className="px-4 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Memories</h2>
            <span className="text-xs glass px-2 py-0.5 rounded-full text-chain-400 mono">{memoryCount}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Stored on Walrus · Verified on Sui</p>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {recentMemories.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Shield className="w-8 h-8 text-muted-foreground mx-auto opacity-40" />
              <p className="text-xs text-muted-foreground">No memories yet.</p>
              <p className="text-xs text-muted-foreground">Start chatting to build your memory chain.</p>
            </div>
          ) : (
            recentMemories.map((mem) => (
              <div key={mem.id} className="memory-card">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span className={`text-xs mono font-medium ${CATEGORY_COLORS[mem.category] || 'text-muted-foreground'}`}>
                    #{mem.category}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {Math.round(mem.importanceScore * 100)}%
                  </span>
                </div>
                <p className="text-xs text-foreground leading-relaxed line-clamp-3">{mem.content}</p>
                <div className="flex items-center gap-2 mt-2">
                  {mem.walrusBlobId && (
                    <span className="flex items-center gap-1 text-xs text-purple-400">
                      <Shield className="w-2.5 h-2.5" /> Walrus
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto mono">
                    {new Date(mem.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Toast */}
      {savedToast && (
        <MemorySavedToast memory={savedToast} onClose={() => setSavedToast(null)} />
      )}
    </div>
  )
}
