import OpenAI from 'openai'

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
})

export const CHAT_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'
export const EMBEDDING_MODEL = 'text-embedding-3-small'

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  })
  return response.data[0].embedding
}

export interface ExtractedMemory {
  shouldSave: boolean
  content: string
  category: 'personal' | 'projects' | 'preferences' | 'facts' | 'goals' | 'general'
  importanceScore: number
  reason: string
}

export async function extractMemoryFromConversation(
  userMessage: string,
  assistantResponse: string
): Promise<ExtractedMemory> {
  const response = await openai.chat.completions.create({
    model: CHAT_MODEL,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You are a memory extraction system. Analyze conversations and decide if there is information worth storing as a long-term memory. 

Extract memories that are: personal facts, user preferences, ongoing projects, goals, important context, or anything the user would want remembered in future conversations.

Do NOT extract: trivial chitchat, generic questions, temporary information, or things the user wouldn't care about remembering.

Respond ONLY with a JSON object:
{
  "shouldSave": boolean,
  "content": "concise memory statement (max 200 chars)",
  "category": "personal" | "projects" | "preferences" | "facts" | "goals" | "general",
  "importanceScore": 0.0-1.0,
  "reason": "brief reason for saving/not saving"
}`,
      },
      {
        role: 'user',
        content: `User said: "${userMessage}"\n\nAssistant replied: "${assistantResponse.slice(0, 500)}"`,
      },
    ],
  })

  try {
    const text = response.choices[0].message.content || '{}'
    return JSON.parse(text) as ExtractedMemory
  } catch {
    return {
      shouldSave: false,
      content: '',
      category: 'general',
      importanceScore: 0,
      reason: 'Failed to parse extraction response',
    }
  }
}

export function buildSystemPrompt(memories: Array<{ content: string; category: string; createdAt: Date }>): string {
  const memoryBlock =
    memories.length > 0
      ? `\n\n## Your Memory of This User\n${memories
          .map((m) => `- [${m.category}] ${m.content}`)
          .join('\n')}`
      : ''

  return `You are MemoryChain AI — a helpful assistant with permanent, blockchain-verified long-term memory. You remember users across conversations via Walrus decentralized storage and the Sui blockchain.

Be helpful, concise, and natural. When relevant, reference what you remember about the user.${memoryBlock}

If the user mentions something personal, a project, or a preference — it will be automatically saved to their permanent memory on Walrus + Sui.`
}
