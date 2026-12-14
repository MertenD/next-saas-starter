import { createOpenRouter } from "@openrouter/ai-sdk-provider"
import { env } from "@/config/env"

/**
 * Shared Vercel AI SDK provider for OpenRouter. Use `aiModel(AI_MODEL)` (or
 * another model id) as the `model` passed to `streamText`/`generateText`: it
 * turns on usage accounting, so every response reports its cost, which
 * `recordAiUsage` (`src/lib/ai-usage.ts`) stores for the admin area.
 */
export const openrouter = createOpenRouter({
  apiKey: env.OPENROUTER_API_KEY,
})

/** An OpenRouter model whose responses include tokens and cost. */
export function aiModel(modelId: string) {
  return openrouter(modelId, { usage: { include: true } })
}

/** Default chat model id, configurable via the `AI_MODEL` env var. */
export const AI_MODEL = env.AI_MODEL
