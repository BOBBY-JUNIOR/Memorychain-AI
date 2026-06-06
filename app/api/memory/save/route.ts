import { saveMemory } from '@/services/memory'
import { z } from 'zod'

export const runtime = 'nodejs'

const SaveSchema = z.object({
  content: z.string().min(1).max(1000),
  category: z.enum(['personal', 'projects', 'preferences', 'facts', 'goals', 'general']).default('general'),
  importanceScore: z.number().min(0).max(1).default(0.5),
  ownerWallet: z.string().optional(),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = SaveSchema.safeParse(body)

    if (!parsed.success) {
      return Response.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    }

    const memory = await saveMemory(parsed.data)
    return Response.json({ success: true, memory })
  } catch (err: any) {
    console.error('[Memory Save] Error:', err)
    return Response.json({ error: err.message || 'Failed to save memory' }, { status: 500 })
  }
}
