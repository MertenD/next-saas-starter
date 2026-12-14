"use client"

import { useQuery } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useUsd } from "@/features/admin/components/ai-costs/cost-ui"
import { cn } from "@/lib/utils"
import { useTRPC } from "@/trpc/client"

export type UserCosts = {
  cost: number
  paid: number | null
}

/** Costs and payments of a month for the users of the current list page. */
export function useUsersCosts(month: string, userIds: string[]) {
  const trpc = useTRPC()
  const query = useQuery({
    ...trpc.admin.aiCostsForUsers.queryOptions({ month, userIds }),
    enabled: userIds.length > 0,
  })
  const byUser = new Map(
    (query.data?.users ?? []).map((entry) => [
      entry.userId,
      { cost: entry.cost, paid: entry.paid } satisfies UserCosts,
    ]),
  )
  return { isLoading: query.isLoading, byUser }
}

/** The cost share of what a user paid; "costs only" for someone who paid nothing. */
export function CostQuota({ costs }: { costs: UserCosts | undefined }) {
  const t = useTranslations("admin.costs")
  if (!costs) return <span className="text-muted-foreground">-</span>
  if (costs.paid === null)
    return <span className="text-muted-foreground">-</span>
  if (costs.paid <= 0) {
    return costs.cost > 0 ? (
      <Badge
        variant="outline"
        className="border-amber-500/40 text-amber-700 dark:text-amber-400"
      >
        {t("costsOnly")}
      </Badge>
    ) : (
      <span className="text-muted-foreground">-</span>
    )
  }
  const quota = Math.round((costs.cost / costs.paid) * 100)
  return (
    <span
      className={cn(
        "tabular-nums",
        quota > 50 && "font-semibold text-destructive",
      )}
    >
      {quota} %
    </span>
  )
}

export function CostValue({
  costs,
  isLoading,
  field,
}: {
  costs: UserCosts | undefined
  isLoading: boolean
  field: "cost" | "paid"
}) {
  const usd = useUsd()
  if (isLoading) return <Skeleton className="ml-auto h-4 w-14" />
  const value = costs?.[field]
  if (value === null || value === undefined) {
    return <span className="text-muted-foreground">-</span>
  }
  return <span className="tabular-nums">{usd(value)}</span>
}
