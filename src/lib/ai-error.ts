import { AI_ERROR_CODES, type AiErrorKind } from "@/config/model/ai-error"

function readStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined
  const { statusCode, lastError, cause } = error as {
    statusCode?: unknown
    lastError?: unknown
    cause?: unknown
  }
  if (typeof statusCode === "number") return statusCode
  // The AI SDK wraps the provider's answer after its retries
  return readStatus(lastError) ?? readStatus(cause)
}

export function classifyAiError(error: unknown): AiErrorKind {
  const status = readStatus(error)
  if (status === 402) return "quota"
  if (status === 429 || (status !== undefined && status >= 500)) return "busy"
  if (status === 401 || status === 403 || status === 404) return "unavailable"
  return "generic"
}

export function toAiErrorCode(error: unknown) {
  return AI_ERROR_CODES[classifyAiError(error)]
}
