import { describe, expect, it } from "vitest"
import { getAiErrorKind } from "@/config/model/ai-error"
import { classifyAiError, toAiErrorCode } from "./ai-error"

describe("classifyAiError", () => {
  it("tells missing credit apart from a busy service", () => {
    expect(classifyAiError({ statusCode: 402 })).toBe("quota")
    expect(classifyAiError({ statusCode: 429 })).toBe("busy")
    expect(classifyAiError({ statusCode: 503 })).toBe("busy")
    expect(classifyAiError({ statusCode: 401 })).toBe("unavailable")
  })

  it("looks inside wrapped errors", () => {
    expect(classifyAiError({ lastError: { statusCode: 402 } })).toBe("quota")
    expect(classifyAiError({ cause: { statusCode: 429 } })).toBe("busy")
  })

  it("falls back to a generic failure", () => {
    expect(classifyAiError(new Error("boom"))).toBe("generic")
    expect(classifyAiError(undefined)).toBe("generic")
  })

  it("can be read back from the message the client gets", () => {
    expect(getAiErrorKind(toAiErrorCode({ statusCode: 402 }))).toBe("quota")
    expect(getAiErrorKind("Network error")).toBeNull()
  })
})
