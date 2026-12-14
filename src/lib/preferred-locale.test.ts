import { describe, expect, it } from "vitest"
import { getPreferredLocale } from "./preferred-locale"

describe("getPreferredLocale", () => {
  it("takes the supported language with the highest weight", () => {
    expect(getPreferredLocale("de-DE,de;q=0.9,en;q=0.8")).toBe("de")
    expect(getPreferredLocale("fr,en;q=0.5,de;q=0.7")).toBe("de")
  })

  it("falls back to the default", () => {
    expect(getPreferredLocale(null)).toBe("en")
    expect(getPreferredLocale("fr-FR")).toBe("en")
    expect(getPreferredLocale("de;q=0")).toBe("en")
  })
})
