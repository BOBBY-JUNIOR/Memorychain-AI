import { prisma } from '@/lib/prisma'
import { fetchMemoryFromWalrus } from '@/services/walrus'
import { verifyMemoryOnChain } from '@/services/sui'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return Response.json({ error: 'id parameter required' }, { status: 400 })
    }

    const memory = await prisma.memory.findUnique({
      where: { id },
      select: {
        id: true,
        content: true,
        category: true,
        walrusBlobId: true,
        suiObjectId: true,
        suiTxDigest: true,
        verified: true,
        createdAt: true,
      },
    })

    if (!memory) {
      return Response.json({ error: 'Memory not found' }, { status: 404 })
    }

    // Verify on Walrus
    let walrusVerified = false
    let walrusData = null
    if (memory.walrusBlobId) {
      walrusData = await fetchMemoryFromWalrus(memory.walrusBlobId)
      walrusVerified = walrusData !== null
    }

    // Verify on Sui
    let suiVerified = false
    let suiObject = null
    if (memory.suiObjectId) {
      suiObject = await verifyMemoryOnChain(memory.suiObjectId)
      suiVerified = suiObject !== null
    }

    return Response.json({
      success: true,
      memory,
      verification: {
        walrus: { verified: walrusVerified, data: walrusData },
        sui: { verified: suiVerified, object: suiObject },
        fullyVerified: walrusVerified && suiVerified,
      },
    })
  } catch (err: any) {
    console.error('[Memory Verify] Error:', err)
    return Response.json({ error: err.message || 'Verification failed' }, { status: 500 })
  }
}
