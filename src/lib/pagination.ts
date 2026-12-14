export type PageItem = number | "start-gap" | "end-gap"

/**
 * The entries of a page navigation: always the first and last page, the current
 * one with its neighbours, and a gap where pages are left out. Never more than
 * seven entries, so it fits on a phone.
 */
export function getPageItems(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  if (page <= 4) return [1, 2, 3, 4, 5, "end-gap", totalPages]
  if (page >= totalPages - 3) {
    return [
      1,
      "start-gap",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ]
  }
  return [1, "start-gap", page - 1, page, page + 1, "end-gap", totalPages]
}
