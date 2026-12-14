"use client"

import { useQuery } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { ErrorView } from "@/components/entity-components"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  FEATURE_COLORS,
  FeatureBar,
  MonthColumns,
  useMonthLabel,
  useUsd,
} from "@/features/admin/components/ai-costs/cost-ui"
import { cn } from "@/lib/utils"
import { useTRPC } from "@/trpc/client"

/** One user's AI costs in a month: by feature and model, compared with what they paid, and the history. */
export function UserCostsSheet({
  user,
  month,
  onOpenChange,
}: {
  user: { id: string; name: string; email: string } | null
  month: string
  onOpenChange: (open: boolean) => void
}) {
  const t = useTranslations("admin.costs")
  const usd = useUsd()
  const label = useMonthLabel()
  const trpc = useTRPC()
  const costs = useQuery({
    ...trpc.admin.userAiCosts.queryOptions({ userId: user?.id ?? "", month }),
    enabled: !!user,
  })

  const data = costs.data
  const total = data?.features.reduce((sum, entry) => sum + entry.cost, 0) ?? 0
  const requests =
    data?.features.reduce((sum, entry) => sum + entry.requests, 0) ?? 0
  const paid = data?.paid.status === "ok" ? data.paid.amount : null

  return (
    <Sheet open={!!user} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{user?.name}</SheetTitle>
          <SheetDescription className="break-all">
            {user?.email}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 pb-6 text-body-sm">
          <p className="font-medium">
            {t("detail.title", { month: label(month) })}
          </p>
          {costs.isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : costs.isError || !data ? (
            <ErrorView onRetry={() => costs.refetch()} />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[
                  [t("detail.month"), usd(total)],
                  [t("detail.allTime"), usd(data.allTime)],
                  [
                    t("detail.perRequest"),
                    usd(requests ? total / requests : 0),
                  ],
                ].map(([name, value]) => (
                  <div key={name} className="rounded-lg border p-2.5">
                    <p className="text-muted-foreground text-caption-sm">
                      {name}
                    </p>
                    <p className="font-semibold text-title-md tabular-nums">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border p-3">
                <div className="flex justify-between">
                  <span>{t("detail.paid")}</span>
                  <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {paid === null ? t("revenueUnavailable") : usd(paid)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t("detail.costs")}</span>
                  <span className="font-semibold tabular-nums">
                    {usd(total)}
                  </span>
                </div>
                {paid !== null && (
                  <div className="mt-1.5 flex justify-between border-t pt-1.5">
                    <span>{t("result")}</span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        paid - total >= 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-destructive",
                      )}
                    >
                      {usd(paid - total)}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <FeatureBar features={data.features} />
                <table className="mt-3 w-full">
                  <thead>
                    <tr className="text-muted-foreground text-caption-sm">
                      <th className="py-1 text-left font-medium">
                        {t("columns.feature")}
                      </th>
                      <th className="py-1 text-right font-medium">
                        {t("columns.requests")}
                      </th>
                      <th className="py-1 text-right font-medium">
                        {t("columns.tokens")}
                      </th>
                      <th className="py-1 text-right font-medium">
                        {t("columns.cost")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.features.map((entry) => (
                      <tr key={entry.feature} className="border-t">
                        <td className="py-1.5">
                          <span className="flex items-center gap-2">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{
                                background: FEATURE_COLORS[entry.feature],
                              }}
                            />
                            {t(`features.${entry.feature}`)}
                          </span>
                        </td>
                        <td className="py-1.5 text-right tabular-nums">
                          {entry.requests}
                        </td>
                        <td className="py-1.5 text-right tabular-nums">
                          {Math.round(entry.tokens / 1000)} k
                        </td>
                        <td className="py-1.5 text-right font-medium tabular-nums">
                          {usd(entry.cost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <p className="mb-1 font-medium">{t("detail.history")}</p>
                <MonthColumns history={data.history} selected={month} />
              </div>

              <div>
                <p className="mb-1 font-medium">{t("detail.models")}</p>
                {data.models.length === 0 ? (
                  <p className="text-muted-foreground">{t("empty")}</p>
                ) : (
                  <ul className="divide-y">
                    {data.models.map((entry) => (
                      <li
                        key={entry.model}
                        className="flex justify-between gap-3 py-1.5"
                      >
                        <span className="break-all">{entry.model}</span>
                        <span className="shrink-0 tabular-nums">
                          {usd(entry.cost)}
                          {entry.cost === 0 && (
                            <span className="ml-1 text-muted-foreground text-caption-sm">
                              {t("free")}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
