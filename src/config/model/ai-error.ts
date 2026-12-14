/**
 * Why an AI request failed, as far as a user can act on it. The codes travel to
 * the client as the error message, never the provider's own text.
 */
export const AI_ERROR_CODES = {
  /** No credit left or a spending limit reached: retrying does not help. */
  quota: "AI_QUOTA",
  /** Rate limited or overloaded: retrying later helps. */
  busy: "AI_BUSY",
  /** Key or model not accepted: only the operator can fix it. */
  unavailable: "AI_UNAVAILABLE",
  generic: "AI_FAILED",
} as const

export type AiErrorKind = keyof typeof AI_ERROR_CODES

/** The kind named in an error message, `null` for other errors. */
export function getAiErrorKind(message: string): AiErrorKind | null {
  const match = Object.entries(AI_ERROR_CODES).find(([, code]) =>
    message.includes(code),
  )
  return match ? (match[0] as AiErrorKind) : null
}
