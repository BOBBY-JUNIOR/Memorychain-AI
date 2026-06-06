'use client'

import './globals.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SuiClientProvider, WalletProvider } from '@mysten/dapp-kit'
import { getFullnodeUrl } from '@mysten/sui/client'
import '@mysten/dapp-kit/dist/index.css'
import { useState } from 'react'

const networks = {
  mainnet: { url: process.env.NEXT_PUBLIC_SUI_NETWORK === 'mainnet'
    ? 'https://sui-mainnet.gateway.tatum.io'
    : getFullnodeUrl('mainnet') },
  testnet: { url: getFullnodeUrl('testnet') },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  const network = (process.env.NEXT_PUBLIC_SUI_NETWORK as 'mainnet' | 'testnet') || 'mainnet'

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>MemoryChain AI</title>
        <meta name="description" content="Permanent AI memory powered by Walrus + Sui blockchain" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <SuiClientProvider networks={networks} defaultNetwork={network}>
            <WalletProvider autoConnect>
              {children}
            </WalletProvider>
          </SuiClientProvider>
        </QueryClientProvider>
      </body>
    </html>
  )
}
