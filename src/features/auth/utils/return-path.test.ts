import { describe, expect, it } from "vitest"
import { getReturnPath, loginUrlReturningTo } from "./return-path"

describe("getReturnPath", () => {
  it("keeps a listed page with its query", () => {
    expect(getReturnPath("/delete-account?token=abc")).toBe(
      "/delete-account?token=abc",
    )
    const url = new URL(
      loginUrlReturningTo("/delete-account?token=abc"),
      "https://app.test",
    )
    expect(getReturnPath(url.searchParams.get("next"))).toBe(
      "/delete-account?token=abc",
    )
  })

  it.each([
    undefined,
    ["/delete-account"],
    "",
    "/dashboard",
    "delete-account",
    "https://evil.test/delete-account",
    "//evil.test/delete-account",
    "/\\evil.test/delete-account",
    "/delete-account/../admin",
    "javascript:alert(1)",
  ])("drops %j", (next) => {
    expect(getReturnPath(next)).toBeUndefined()
  })
})
