import { listMemories } from '@/services/memory'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const wallet = searchParams.get('wallet') || undefined
    const category = searchParams.get('category') || undefined
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)

    const result = await listMemories({ ownerWallet: wallet, category, page, limit })
    return Response.json({ success: true, ...result })
  } catch (err: any) {
    console.error('[Memory List] Error:', err)
    return Response.json({ error: err.message || 'Failed to list memories' }, { status: 500 })
  }
}
