import { searchSimilarMemories } from '@/services/memory'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q')
    const wallet = searchParams.get('wallet') || undefined
    const limit = Math.min(parseInt(searchParams.get('limit') || '5'), 20)

    if (!query) {
      return Response.json({ error: 'q parameter required' }, { status: 400 })
    }

    const results = await searchSimilarMemories(query, { ownerWallet: wallet, limit })
    return Response.json({ success: true, results })
  } catch (err: any) {
    console.error('[Memory Search] Error:', err)
    return Response.json({ error: err.message || 'Search failed' }, { status: 500 })
  }
}
