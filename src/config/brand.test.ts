import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { appIconSvg } from "./brand"

describe("app icon", () => {
  it("is the same in src/app/icon.svg", () => {
    const file = readFileSync("src/app/icon.svg", "utf8").replace(/\r\n/g, "\n")
    expect(file).toBe(appIconSvg())
  })
})
