import prisma from "@/lib/db"
import { createLogger } from "@/lib/logging/logger"

const log = createLogger("ai-usage")

/**
 * The AI features whose costs the admin area shows. A new AI call gets its own
 * entry here, a label in `admin.costs.features` and a color in `cost-ui.tsx`.
 */
export const AI_FEATURES = ["chat"] as const
export type AiFeature = (typeof AI_FEATURES)[number]

type UsageLike = {
  inputTokens?: number | undefined
  outputTokens?: number | undefined
}

/**
 * The cost OpenRouter reports for a request (`usage: { include: true }` on the
 * model, see `src/lib/ai.ts`), in US dollars. `0` when the provider sent none
 * (free models, or the field is missing).
 */
export function reportedCost(providerMetadata: unknown): number {
  const openrouter = (providerMetadata as Record<string, unknown> | undefined)
    ?.openrouter as Record<string, unknown> | undefined
  const usage = openrouter?.usage as Record<string, unknown> | undefined
  const cost = usage?.cost
  return typeof cost === "number" && Number.isFinite(cost) && cost > 0
    ? cost
    : 0
}

/**
 * Stores what one AI request cost, for the admin cost overview. Never throws:
 * a failed write must not break the feature the user is using.
 */
export async function recordAiUsage(input: {
  userId: string
  feature: AiFeature
  model: string
  usage?: UsageLike
  providerMetadata?: unknown
}) {
  try {
    await prisma.aiUsage.create({
      data: {
        userId: input.userId,
        feature: input.feature,
        model: input.model,
        inputTokens: input.usage?.inputTokens ?? 0,
        outputTokens: input.usage?.outputTokens ?? 0,
        cost: reportedCost(input.providerMetadata),
      },
    })
  } catch (error) {
    log.error(
      { err: error, userId: input.userId, feature: input.feature },
      "Could not record the AI usage",
    )
  }
}
