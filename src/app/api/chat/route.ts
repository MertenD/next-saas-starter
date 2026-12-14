import { env } from "@/config/env"
import { isPaidPlan, PRO_REQUIRED_ERROR } from "@/config/model/plan"
import { chatRequestSchema } from "@/features/demo/ai/schema/ai-chat-schema"
import { startChatStream } from "@/features/demo/ai/server/chat"
import { toAiErrorCode } from "@/lib/ai-error"
import { getEnforcedPlanId, getSessionOnServer } from "@/lib/auth-utils"
import { setLogUserId } from "@/lib/logging/context"
import { withRequestLogging } from "@/lib/logging/request-logging"

export const maxDuration = 30

export const POST = withRequestLogging(async (req: Request) => {
  const session = await getSessionOnServer()
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }
  setLogUserId(session.user.id)

  // The AI chat is the Pro feature. Every request here starts a paid model call
  // (also regenerate, edit and retry). Resuming a running answer is not gated.
  if (!isPaidPlan(await getEnforcedPlanId(session.user.id))) {
    return Response.json({ error: PRO_REQUIRED_ERROR }, { status: 403 })
  }

  if (!env.OPENROUTER_API_KEY) {
    return Response.json(
      { error: "OPENROUTER_API_KEY is not configured." },
      { status: 503 },
    )
  }

  let json: unknown
  try {
    json = await req.json()
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 })
  }

  const parsed = chatRequestSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: "Invalid chat request." }, { status: 400 })
  }

  const answer = await startChatStream(session.user.id, parsed.data)
  if (!answer.ok) {
    // A code the chat translates, never the provider's own text
    return Response.json(
      { error: toAiErrorCode(answer.error) },
      { status: 502 },
    )
  }

  return new Response(answer.stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
})
