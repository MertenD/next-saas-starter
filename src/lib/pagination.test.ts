import { describe, expect, it } from "vitest"
import { getPageItems } from "./pagination"

describe("getPageItems", () => {
  it("lists every page when there are few", () => {
    expect(getPageItems(1, 3)).toEqual([1, 2, 3])
    expect(getPageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it("keeps first, last and the neighbours of the current page", () => {
    expect(getPageItems(1, 64)).toEqual([1, 2, 3, 4, 5, "end-gap", 64])
    expect(getPageItems(30, 64)).toEqual([
      1,
      "start-gap",
      29,
      30,
      31,
      "end-gap",
      64,
    ])
    expect(getPageItems(64, 64)).toEqual([1, "start-gap", 60, 61, 62, 63, 64])
  })

  it("never returns more than seven entries", () => {
    for (let page = 1; page <= 20; page++) {
      expect(getPageItems(page, 20)).toHaveLength(7)
      expect(getPageItems(page, 20)).toContain(page)
    }
  })
})
