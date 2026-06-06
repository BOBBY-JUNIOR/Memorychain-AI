'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Brain, Zap, Link2, Shield } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, hsl(217,100%,60%), transparent)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full opacity-8 blur-3xl"
          style={{ background: 'radial-gradient(circle, hsl(260,100%,60%), transparent)' }} />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto text-center space-y-8">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-xl glow-blue flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}>
            <Brain className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold chain-text" style={{ fontFamily: 'Syne, sans-serif' }}>
            MemoryChain
          </span>
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold leading-tight" style={{ fontFamily: 'Syne, sans-serif' }}>
          AI Memory
          <br />
          <span className="chain-text">On-Chain Forever</span>
        </h1>

        <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          Permanent, verifiable, user-owned AI memory. Every conversation stored on{' '}
          <span className="text-purple-400 font-medium">Walrus</span> decentralized storage,
          ownership locked on the{' '}
          <span className="text-chain-400 font-medium">Sui blockchain</span> via Tatum enterprise RPC.
        </p>

        <div className="flex flex-wrap gap-3 justify-center text-sm">
          {[
            { icon: Brain, label: 'Semantic Memory' },
            { icon: Shield, label: 'Walrus Storage' },
            { icon: Link2, label: 'Sui Blockchain' },
            { icon: Zap, label: 'Tatum RPC' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="glass px-4 py-2 rounded-full flex items-center gap-2 text-muted-foreground">
              <Icon className="w-4 h-4 text-chain-400" />
              {label}
            </div>
          ))}
        </div>

        <button
          onClick={() => router.push('/dashboard')}
          className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-white transition-all duration-300 hover:scale-105 glow-blue"
          style={{ background: 'linear-gradient(135deg, hsl(217,100%,60%), hsl(260,100%,60%))' }}
        >
          <Brain className="w-5 h-5" />
          Open Dashboard
        </button>

        <p className="text-xs text-muted-foreground mono">
          Built for Tatum × Walrus Hackathon — May/June 2026
        </p>
      </div>
    </main>
  )
}
