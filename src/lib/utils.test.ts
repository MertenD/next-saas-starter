import { readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"
import { cn } from "@/lib/utils"

const typeTokens = [
  ...readFileSync("src/app/globals.css", "utf8").matchAll(
    /^\s*--text-([a-z]+(?:-[a-z]+)*):/gm,
  ),
].map((match) => match[1])

describe("cn", () => {
  test("keeps the text color next to every type token of globals.css", () => {
    expect(typeTokens.length).toBeGreaterThan(0)
    for (const token of typeTokens) {
      expect(cn("text-primary-foreground", `text-${token}`)).toBe(
        `text-primary-foreground text-${token}`,
      )
    }
  })

  test("still lets a later type size replace an earlier one", () => {
    expect(cn("text-button-md", "text-button-sm")).toBe("text-button-sm")
    expect(cn("text-button-md", "text-xs")).toBe("text-xs")
  })
})
