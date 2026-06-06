const PUBLISHER_URL =
  process.env.WALRUS_PUBLISHER_URL || 'https://publisher.walrus.space'
const AGGREGATOR_URL =
  process.env.WALRUS_AGGREGATOR_URL || 'https://aggregator.walrus.space'
const USE_MOCK = process.env.WALRUS_USE_MOCK === 'true'

export interface WalrusMemoryBlob {
  id: string
  content: string
  category: string
  timestamp: number
  ownerWallet?: string
  importanceScore: number
}

export interface WalrusStoreResult {
  blobId: string
  url: string
  mock?: boolean
}

export async function storeMemoryOnWalrus(
  blob: WalrusMemoryBlob
): Promise<WalrusStoreResult> {
  if (USE_MOCK) {
    const mockId = `mock-blob-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    return {
      blobId: mockId,
      url: `${AGGREGATOR_URL}/v1/${mockId}`,
      mock: true,
    }
  }

  const payload = JSON.stringify(blob)

  const response = await fetch(`${PUBLISHER_URL}/v1/store?epochs=5`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: Buffer.from(payload, 'utf-8'),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Walrus store failed: ${response.status} — ${text}`)
  }

  const data = await response.json()

  // Walrus returns { newlyCreated: { blobObject: { blobId } } } or { alreadyCertified: { blobId } }
  const blobId =
    data?.newlyCreated?.blobObject?.blobId ||
    data?.alreadyCertified?.blobId ||
    data?.blobId

  if (!blobId) {
    throw new Error(`Walrus returned unexpected response: ${JSON.stringify(data)}`)
  }

  return {
    blobId,
    url: `${AGGREGATOR_URL}/v1/${blobId}`,
  }
}

export async function fetchMemoryFromWalrus(blobId: string): Promise<WalrusMemoryBlob | null> {
  if (USE_MOCK || blobId.startsWith('mock-blob-')) {
    return null
  }

  try {
    const response = await fetch(`${AGGREGATOR_URL}/v1/${blobId}`)
    if (!response.ok) return null
    const data = await response.json()
    return data as WalrusMemoryBlob
  } catch (err) {
    console.error('[Walrus] fetchMemory error:', err)
    return null
  }
}
