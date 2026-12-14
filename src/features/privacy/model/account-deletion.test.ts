import { describe, expect, it } from "vitest"
import { BILLING_DELETION_FAILED, getDeletionFailure } from "./account-deletion"

describe("getDeletionFailure", () => {
  it("tells apart what the user can do", () => {
    expect(
      getDeletionFailure({ code: BILLING_DELETION_FAILED, status: 500 }),
    ).toBe("billing")
    expect(getDeletionFailure({ code: "INVALID_TOKEN", status: 404 })).toBe(
      "invalidLink",
    )
    expect(getDeletionFailure({ status: 401 })).toBe("signedOut")
    expect(getDeletionFailure({ status: 500 })).toBe("failed")
  })
})
