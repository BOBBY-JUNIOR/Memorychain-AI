import { openai, CHAT_MODEL, buildSystemPrompt, extractMemoryFromConversation } from '@/lib/openai'
import { searchSimilarMemories, saveMemory } from '@/services/memory'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  try {
    const { messages, wallet } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: 'messages array required' }, { status: 400 })
    }

    const userMessage = messages[messages.length - 1]?.content || ''

    // 1. Fetch relevant memories via semantic search
    const relevantMemories = await searchSimilarMemories(userMessage, {
      ownerWallet: wallet,
      limit: 5,
      threshold: 0.35,
    }).catch(() => [])

    // 2. Build system prompt with injected memories
    const systemPrompt = buildSystemPrompt(relevantMemories)

    // 3. Stream response
    const stream = await openai.chat.completions.create({
      model: CHAT_MODEL,
      stream: true,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.slice(-20), // keep last 20 messages for context
      ],
    })

    // Collect full response for memory extraction
    let fullResponse = ''

    const readableStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()

        // Stream SSE events
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content || ''
          if (delta) {
            fullResponse += delta
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: delta })}\n\n`))
          }
        }

        // Memory extraction after response completes (async, non-blocking to client)
        controller.enqueue(encoder.encode(`data: [DONE]\n\n`))
        controller.close()

        // Extract and save memory in background
        extractMemoryFromConversation(userMessage, fullResponse)
          .then(async (extracted) => {
            if (extracted.shouldSave && extracted.content) {
              await saveMemory({
                content: extracted.content,
                category: extracted.category,
                importanceScore: extracted.importanceScore,
                ownerWallet: wallet,
              }).catch((err) => console.error('[Chat] Memory save failed:', err))
            }
          })
          .catch((err) => console.error('[Chat] Memory extraction failed:', err))
      },
    })

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (err: any) {
    console.error('[Chat API] Error:', err)
    return Response.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
