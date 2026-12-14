/**
 * Months of the cost overview: calendar months in UTC, written "YYYY-MM".
 * Pure, used on the server and in the month picker.
 */
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

export function currentMonth(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`
}

/** The month `offset` months away (negative for earlier). */
export function shiftMonth(month: string, offset: number): string {
  const [year, index] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year ?? 1970, (index ?? 1) - 1 + offset, 1))
  return currentMonth(date)
}

/** Start (inclusive) and end (exclusive) of a month. */
export function monthRange(month: string): { start: Date; end: Date } {
  const [year, index] = month.split("-").map(Number)
  const start = new Date(Date.UTC(year ?? 1970, (index ?? 1) - 1, 1))
  const end = new Date(Date.UTC(year ?? 1970, index ?? 1, 1))
  return { start, end }
}

/** The `count` months ending with `month`, oldest first. */
export function monthsUpTo(month: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    shiftMonth(month, i - count + 1),
  )
}
