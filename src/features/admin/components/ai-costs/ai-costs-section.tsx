"use client"

import { useQuery } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { ErrorView } from "@/components/entity-components"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  FEATURE_COLORS,
  FeatureBar,
  MonthColumns,
  MonthPicker,
  useCostMonth,
  useUsd,
} from "@/features/admin/components/ai-costs/cost-ui"
import { UserCostsSheet } from "@/features/admin/components/ai-costs/user-costs-sheet"
import { StatCard } from "@/features/admin/components/stat-card"
import { useTRPC } from "@/trpc/client"

/**
 * AI costs of a month (OpenRouter, recorded per request) next to the revenue
 * (Polar, live): totals, by feature, six months, the most expensive users.
 */
export function AiCostsSection() {
  const t = useTranslations("admin.costs")
  const usd = useUsd()
  const trpc = useTRPC()
  const [month, setMonth] = useCostMonth()
  const [user, setUser] = useState<{
    id: string
    name: string
    email: string
  } | null>(null)
  const query = useQuery(trpc.admin.aiCosts.queryOptions({ month }))

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-semibold text-display-sm">{t("title")}</h2>
        <p className="text-muted-foreground text-body-sm">{t("description")}</p>
      </div>
      <MonthPicker month={month} onChange={setMonth} />
    </div>
  )

  if (query.isLoading) {
    return (
      <section className="flex flex-col gap-4">
        {header}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={`cost-tile-${i}`} className="h-28 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </section>
    )
  }
  if (query.isError || !query.data) {
    return (
      <section className="flex flex-col gap-4">
        {header}
        <ErrorView onRetry={() => query.refetch()} />
      </section>
    )
  }

  const data = query.data
  const cost = data.features.reduce((sum, entry) => sum + entry.cost, 0)
  const requests = data.features.reduce((sum, entry) => sum + entry.requests, 0)
  const revenueByMonth = data.revenue.status === "ok" ? data.revenue.data : null
  const revenue = revenueByMonth?.[month]
  const top = [...data.features].sort((a, b) => b.cost - a.cost)[0]
  const revenueHint =
    data.revenue.status === "disabled"
      ? t("revenueDisabled")
      : data.revenue.status === "error"
        ? t("revenueUnavailable")
        : undefined

  return (
    <section className="flex flex-col gap-4">
      {header}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("tiles.revenue")}
          value={revenue ? usd(revenue.revenue) : "-"}
          hint={
            revenue
              ? t("tiles.revenueNet", { net: usd(revenue.netRevenue) })
              : revenueHint
          }
        />
        <StatCard
          label={t("tiles.costs")}
          value={usd(cost)}
          hint={t("tiles.costsHint", { requests })}
        />
        <StatCard
          label={t("tiles.result")}
          value={revenue ? usd(revenue.revenue - cost) : "-"}
          hint={t("tiles.resultHint")}
        />
        <StatCard
          label={t("tiles.quota")}
          value={
            revenue?.revenue
              ? `${Math.round((cost / revenue.revenue) * 100)} %`
              : "-"
          }
          hint={t("tiles.quotaHint")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-title-md">
              {revenueByMonth ? t("chart.withRevenue") : t("chart.costsOnly")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MonthColumns
              history={data.history}
              revenue={revenueByMonth}
              selected={month}
              onSelect={setMonth}
            />
            <p className="mt-2 text-muted-foreground text-caption-sm">
              {revenueByMonth ? t("chart.hintRevenue") : t("chart.hint")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-title-md">{t("byFeature")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <FeatureBar features={data.features} />
            <ul className="flex flex-col gap-1.5 text-body-sm">
              {data.features.map((entry) => (
                <li key={entry.feature} className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: FEATURE_COLORS[entry.feature] }}
                  />
                  <span className="flex-1">
                    {t(`features.${entry.feature}`)}
                  </span>
                  <span className="w-12 text-right text-muted-foreground tabular-nums">
                    {cost ? Math.round((entry.cost / cost) * 100) : 0} %
                  </span>
                  <span className="w-20 text-right font-medium tabular-nums">
                    {usd(entry.cost)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground text-caption-sm">
              {t("freeRequests", { count: data.freeRequests })}
              {top &&
                top.cost > 0 &&
                ` ${t("topFeature", { feature: t(`features.${top.feature}`) })}`}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-title-md">{t("topUsers")}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.topUsers.length === 0 ? (
            <p className="text-muted-foreground text-body-sm">{t("empty")}</p>
          ) : (
            <ul className="divide-y text-body-sm">
              {data.topUsers.map((entry) => (
                <li key={entry.userId}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-accent"
                    onClick={() =>
                      setUser({
                        id: entry.userId,
                        name: entry.name,
                        email: entry.email,
                      })
                    }
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {entry.name}
                      </span>
                      <span className="block truncate text-muted-foreground text-caption-sm">
                        {t("requests", { count: entry.requests })}
                      </span>
                    </span>
                    <FeatureBar
                      features={entry.features}
                      className="hidden w-32 sm:flex"
                    />
                    <span className="w-20 text-right font-semibold tabular-nums">
                      {usd(entry.cost)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-muted-foreground text-caption-sm">
            {t("perActiveUser", {
              value: usd(data.activeUsers ? cost / data.activeUsers : 0),
              count: data.activeUsers,
            })}
          </p>
        </CardContent>
      </Card>

      <UserCostsSheet
        user={user}
        month={month}
        onOpenChange={(open) => !open && setUser(null)}
      />
    </section>
  )
}
