import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { generateEmbedding } from '@/lib/openai'
import { storeMemoryOnWalrus } from './walrus'
import { registerMemoryOnChain } from './sui'

export async function saveMemory(params: {
  content: string
  category: string
  importanceScore: number
  ownerWallet?: string
}) {
  const { content, category, importanceScore, ownerWallet } = params

  // 1. Generate vector embedding
  const embedding = await generateEmbedding(content)
  const contentHash = crypto.createHash('sha256').update(content).digest('hex')

  // 2. Store on Walrus
  let walrusBlobId: string | null = null
  try {
    const walrusResult = await storeMemoryOnWalrus({
      id: `mem-${Date.now()}`,
      content,
      category,
      timestamp: Date.now(),
      ownerWallet,
      importanceScore,
    })
    walrusBlobId = walrusResult.blobId
  } catch (err) {
    console.error('[Memory] Walrus store failed:', err)
  }

  // 3. Register on Sui (optional — requires deployed contract)
  let suiObjectId: string | null = null
  let suiTxDigest: string | null = null
  if (walrusBlobId) {
    try {
      const suiResult = await registerMemoryOnChain({
        contentHash,
        blobId: walrusBlobId,
        category,
        importanceScore,
        ownerWallet,
      })
      if (suiResult) {
        suiObjectId = suiResult.objectId
        suiTxDigest = suiResult.txDigest
      }
    } catch (err) {
      console.error('[Memory] Sui registration failed:', err)
    }
  }

  // 4. Save to PostgreSQL with embedding
  const memory = await prisma.$queryRawUnsafe<any[]>(
    `INSERT INTO memories (id, content, category, "importanceScore", embedding, "walrusBlobId", "suiObjectId", "suiTxDigest", "ownerWallet", verified, "createdAt", "updatedAt")
     VALUES (gen_random_uuid(), $1, $2, $3, $4::vector, $5, $6, $7, $8, false, NOW(), NOW())
     RETURNING id, content, category, "importanceScore", "walrusBlobId", "suiObjectId", "suiTxDigest", "ownerWallet", verified, "createdAt"`,
    content,
    category,
    importanceScore,
    JSON.stringify(embedding),
    walrusBlobId,
    suiObjectId,
    suiTxDigest,
    ownerWallet || null
  )

  return memory[0]
}

export async function searchSimilarMemories(
  query: string,
  options: { ownerWallet?: string; limit?: number; threshold?: number } = {}
) {
  const { ownerWallet, limit = 5, threshold = 0.3 } = options
  const embedding = await generateEmbedding(query)

  const walletFilter = ownerWallet
    ? `AND ("ownerWallet" = '${ownerWallet}' OR "ownerWallet" IS NULL)`
    : ''

  const results = await prisma.$queryRawUnsafe<any[]>(
    `SELECT id, content, category, "importanceScore", "walrusBlobId", "suiObjectId", "ownerWallet", verified, "createdAt",
            1 - (embedding <=> $1::vector) as similarity
     FROM memories
     WHERE embedding IS NOT NULL
       AND 1 - (embedding <=> $1::vector) > $2
       ${walletFilter}
     ORDER BY similarity DESC
     LIMIT $3`,
    JSON.stringify(embedding),
    threshold,
    limit
  )

  return results
}

export async function listMemories(params: {
  ownerWallet?: string
  category?: string
  page?: number
  limit?: number
}) {
  const { ownerWallet, category, page = 1, limit = 20 } = params
  const skip = (page - 1) * limit

  const where: any = {}
  if (ownerWallet) where.ownerWallet = ownerWallet
  if (category) where.category = category

  const [items, total] = await prisma.$transaction([
    prisma.memory.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        content: true,
        category: true,
        importanceScore: true,
        walrusBlobId: true,
        suiObjectId: true,
        suiTxDigest: true,
        ownerWallet: true,
        verified: true,
        createdAt: true,
      },
    }),
    prisma.memory.count({ where }),
  ])

  return { items, total, page, pages: Math.ceil(total / limit) }
}

export async function getMemoryStats(ownerWallet?: string) {
  const where: any = ownerWallet ? { ownerWallet } : {}

  const [total, onChain, onWalrus, byCategory] = await prisma.$transaction([
    prisma.memory.count({ where }),
    prisma.memory.count({ where: { ...where, suiObjectId: { not: null } } }),
    prisma.memory.count({ where: { ...where, walrusBlobId: { not: null } } }),
    prisma.memory.groupBy({
      by: ['category'],
      where,
      _count: true,
      orderBy: { _count: { category: 'desc' } },
    }),
  ])

  return { total, onChain, onWalrus, byCategory }
}
