import { monthRange, monthsUpTo } from "@/features/admin/model/cost-month"
import {
  getMonthlyRevenue,
  getPaidByUser,
} from "@/features/admin/server/polar-revenue"
import { AI_FEATURES, type AiFeature } from "@/lib/ai-usage"
import prisma from "@/lib/db"

/** Months shown in the history charts. */
const HISTORY_MONTHS = 6
/** Users listed as the most expensive ones. */
const TOP_USERS = 5

type FeatureCost = { feature: AiFeature; cost: number; requests: number }

const asFeature = (value: string): AiFeature =>
  (AI_FEATURES as readonly string[]).includes(value)
    ? (value as AiFeature)
    : "chat"

/** Costs per feature, every feature present (0 when unused), in a fixed order. */
function byFeature(
  rows: Array<{ feature: string; cost: number; requests: number }>,
): FeatureCost[] {
  return AI_FEATURES.map((feature) => {
    const matching = rows.filter((row) => asFeature(row.feature) === feature)
    return {
      feature,
      cost: matching.reduce((sum, row) => sum + row.cost, 0),
      requests: matching.reduce((sum, row) => sum + row.requests, 0),
    }
  })
}

/** Costs per month and feature, optionally of one user. */
async function monthlyHistory(months: string[], userId?: string) {
  const first = months[0]
  const last = months.at(-1)
  if (!first || !last) return []
  const start = monthRange(first).start
  const end = monthRange(last).end
  const rows = await prisma.$queryRaw<
    Array<{ month: string; feature: string; cost: number; requests: number }>
  >`
    SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month,
           feature,
           COALESCE(SUM(cost), 0)::float AS cost,
           COUNT(*)::int AS requests
    FROM "AiUsage"
    WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
      AND (${userId ?? null}::text IS NULL OR "userId" = ${userId ?? null})
    GROUP BY 1, 2
  `
  return months.map((month) => ({
    month,
    features: byFeature(rows.filter((row) => row.month === month)),
  }))
}

/**
 * The admin overview of a month: AI costs per feature, the six months before,
 * the most expensive users, and the revenue from Polar for comparison.
 */
export async function getAiCostsOverview(month: string) {
  const { start, end } = monthRange(month)
  const where = { createdAt: { gte: start, lt: end } }
  const months = monthsUpTo(month, HISTORY_MONTHS)

  const [groups, freeRequests, activeUsers, top, history, revenue] =
    await Promise.all([
      prisma.aiUsage.groupBy({
        by: ["feature"],
        where,
        _sum: { cost: true },
        _count: { _all: true },
      }),
      prisma.aiUsage.count({ where: { ...where, cost: 0 } }),
      prisma.aiUsage.groupBy({ by: ["userId"], where }),
      prisma.aiUsage.groupBy({
        by: ["userId"],
        where,
        _sum: { cost: true },
        _count: { _all: true },
        orderBy: { _sum: { cost: "desc" } },
        take: TOP_USERS,
      }),
      monthlyHistory(months),
      getMonthlyRevenue(months),
    ])

  const topIds = top.map((entry) => entry.userId)
  const [users, topFeatures] = topIds.length
    ? await Promise.all([
        prisma.user.findMany({
          where: { id: { in: topIds } },
          select: { id: true, name: true, email: true },
        }),
        prisma.aiUsage.groupBy({
          by: ["userId", "feature"],
          where: { ...where, userId: { in: topIds } },
          _sum: { cost: true },
          _count: { _all: true },
        }),
      ])
    : [[], []]
  const userById = new Map(users.map((user) => [user.id, user]))

  return {
    month,
    features: byFeature(
      groups.map((group) => ({
        feature: group.feature,
        cost: group._sum.cost ?? 0,
        requests: group._count._all,
      })),
    ),
    freeRequests,
    activeUsers: activeUsers.length,
    topUsers: top.map((entry) => ({
      userId: entry.userId,
      name: userById.get(entry.userId)?.name ?? "",
      email: userById.get(entry.userId)?.email ?? "",
      cost: entry._sum.cost ?? 0,
      requests: entry._count._all,
      features: byFeature(
        topFeatures
          .filter((row) => row.userId === entry.userId)
          .map((row) => ({
            feature: row.feature,
            cost: row._sum.cost ?? 0,
            requests: row._count._all,
          })),
      ),
    })),
    history,
    revenue,
  }
}

/**
 * Costs (per feature) and what was paid in a month, for the users of one page
 * of the admin user list.
 */
export async function getCostsForUsers(month: string, userIds: string[]) {
  const { start, end } = monthRange(month)
  const [rows, paid] = await Promise.all([
    userIds.length
      ? prisma.aiUsage.groupBy({
          by: ["userId", "feature"],
          where: {
            createdAt: { gte: start, lt: end },
            userId: { in: userIds },
          },
          _sum: { cost: true },
          _count: { _all: true },
        })
      : [],
    getPaidByUser(month),
  ])

  return {
    paidStatus: paid.status,
    users: userIds.map((userId) => {
      const features = byFeature(
        rows
          .filter((row) => row.userId === userId)
          .map((row) => ({
            feature: row.feature,
            cost: row._sum.cost ?? 0,
            requests: row._count._all,
          })),
      )
      return {
        userId,
        cost: features.reduce((sum, entry) => sum + entry.cost, 0),
        features,
        paid: paid.status === "ok" ? (paid.data[userId] ?? 0) : null,
      }
    }),
  }
}

/** Everything about one user's AI costs: the month by feature and model, all time, history, paid. */
export async function getUserAiCosts(userId: string, month: string) {
  const { start, end } = monthRange(month)
  const where = { userId, createdAt: { gte: start, lt: end } }
  const months = monthsUpTo(month, HISTORY_MONTHS)

  const [features, models, allTime, history, paid] = await Promise.all([
    prisma.aiUsage.groupBy({
      by: ["feature"],
      where,
      _sum: { cost: true, inputTokens: true, outputTokens: true },
      _count: { _all: true },
    }),
    prisma.aiUsage.groupBy({
      by: ["model"],
      where,
      _sum: { cost: true },
      _count: { _all: true },
      orderBy: { _sum: { cost: "desc" } },
    }),
    prisma.aiUsage.aggregate({ where: { userId }, _sum: { cost: true } }),
    monthlyHistory(months, userId),
    getPaidByUser(month),
  ])

  return {
    month,
    features: AI_FEATURES.map((feature) => {
      const row = features.find((entry) => asFeature(entry.feature) === feature)
      return {
        feature,
        cost: row?._sum.cost ?? 0,
        requests: row?._count._all ?? 0,
        tokens: (row?._sum.inputTokens ?? 0) + (row?._sum.outputTokens ?? 0),
      }
    }),
    models: models.map((entry) => ({
      model: entry.model,
      cost: entry._sum.cost ?? 0,
      requests: entry._count._all,
    })),
    allTime: allTime._sum.cost ?? 0,
    history,
    paid:
      paid.status === "ok"
        ? { status: "ok" as const, amount: paid.data[userId] ?? 0 }
        : { status: paid.status },
  }
}
