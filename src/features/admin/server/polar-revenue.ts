import { RFCDate } from "@polar-sh/sdk/types/rfcdate.js"
import { monthRange } from "@/features/admin/model/cost-month"
import { createLogger } from "@/lib/logging/logger"
import { isPolarEnabled, polarClient } from "@/lib/polar"

const log = createLogger("polar-revenue")

const POLAR_TIMEOUT_MS = 8000
/** Most order pages (100 each) read for one month. */
const MAX_ORDER_PAGES = 10

export type RevenueResult<T> =
  | { status: "ok"; data: T }
  | { status: "disabled" }
  | { status: "error" }

/**
 * Revenue per month from the Polar Metrics API, in US dollars. Live, nothing
 * is stored. `revenue` is what customers paid, `netRevenue` what is left after
 * Polar's fees and taxes. Never throws.
 */
export async function getMonthlyRevenue(
  months: string[],
): Promise<
  RevenueResult<
    Record<
      string,
      { revenue: number; netRevenue: number; subscriptions: number }
    >
  >
> {
  if (!isPolarEnabled || !polarClient) return { status: "disabled" }
  const first = months[0]
  const last = months.at(-1)
  if (!first || !last) return { status: "ok", data: {} }

  try {
    const metrics = await polarClient.metrics.get(
      {
        startDate: new RFCDate(monthRange(first).start),
        endDate: new RFCDate(new Date(monthRange(last).end.getTime() - 1)),
        interval: "month",
        timezone: "UTC",
      },
      { timeoutMs: POLAR_TIMEOUT_MS },
    )
    const data: Record<
      string,
      { revenue: number; netRevenue: number; subscriptions: number }
    > = {}
    for (const period of metrics.periods) {
      const month = `${period.timestamp.getUTCFullYear()}-${String(period.timestamp.getUTCMonth() + 1).padStart(2, "0")}`
      data[month] = {
        revenue: Number(period.revenue) / 100,
        netRevenue: Number(period.netRevenue) / 100,
        subscriptions: Number(period.activeSubscriptions),
      }
    }
    return { status: "ok", data }
  } catch (error) {
    log.error({ err: error }, "Could not load the monthly revenue from Polar")
    return { status: "error" }
  }
}

/**
 * What each user paid in a month (sum of their orders, minus refunds), in US
 * dollars, keyed by user id (the Polar customer's external id). Reads the
 * newest orders until the month is passed. Never throws.
 */
export async function getPaidByUser(
  month: string,
): Promise<RevenueResult<Record<string, number>>> {
  if (!isPolarEnabled || !polarClient) return { status: "disabled" }
  const { start, end } = monthRange(month)

  try {
    const paid: Record<string, number> = {}
    let page = 1
    while (page <= MAX_ORDER_PAGES) {
      const response = await polarClient.orders.list(
        { page, limit: 100, sorting: ["-created_at"] },
        { timeoutMs: POLAR_TIMEOUT_MS },
      )
      const { items, pagination } = response.result
      let reachedOlder = false
      for (const order of items) {
        if (order.createdAt >= end) continue
        if (order.createdAt < start) {
          reachedOlder = true
          continue
        }
        const userId = order.customer.externalId
        if (!userId || !order.paid) continue
        paid[userId] =
          (paid[userId] ?? 0) + (order.totalAmount - order.refundedAmount) / 100
      }
      if (reachedOlder || page >= pagination.maxPage) break
      page++
    }
    return { status: "ok", data: paid }
  } catch (error) {
    log.error({ err: error }, "Could not load the orders from Polar")
    return { status: "error" }
  }
}
