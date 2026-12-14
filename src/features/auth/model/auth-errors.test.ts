import { describe, expect, it } from "vitest"
import {
  EMAIL_UNDELIVERABLE,
  isEmailError,
  isExplainedAuthError,
  isPolarEmailRejection,
} from "./auth-errors"

describe("isPolarEmailRejection", () => {
  it("spots Polar refusing the address", () => {
    expect(
      isPolarEmailRejection({
        detail: [
          {
            loc: ["body", "individual", "email"],
            msg: "The domain name example.com does not accept email.",
            type: "value_error",
          },
        ],
      }),
    ).toBe(true)
  })

  it.each([
    null,
    "error",
    new Error("network down"),
    { detail: "Unauthorized" },
    { detail: [{ loc: ["body", "name"], msg: "too long" }] },
  ])("ignores %j", (error) => {
    expect(isPolarEmailRejection(error)).toBe(false)
  })
})

describe("auth error codes", () => {
  it("knows which ones to explain and which belong to the email", () => {
    expect(isExplainedAuthError(EMAIL_UNDELIVERABLE)).toBe(true)
    expect(isExplainedAuthError("FAILED_TO_CREATE_USER")).toBe(false)
    expect(isExplainedAuthError(undefined)).toBe(false)
    expect(isEmailError("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")).toBe(true)
    expect(isEmailError("PASSWORD_TOO_SHORT")).toBe(false)
  })
})
