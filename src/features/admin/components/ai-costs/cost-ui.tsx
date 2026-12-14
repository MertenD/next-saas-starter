"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { parseAsString, useQueryState } from "nuqs"
import { Button } from "@/components/ui/button"
import {
  currentMonth,
  MONTH_PATTERN,
  monthRange,
  shiftMonth,
} from "@/features/admin/model/cost-month"
import type { AiFeature } from "@/lib/ai-usage"
import { cn } from "@/lib/utils"

/** Colors of the features in every cost chart. */
export const FEATURE_COLORS: Record<AiFeature, string> = {
  chat: "var(--chart-1)",
}

/** The month of the cost views, shared through `?month=` (calendar month in UTC). */
export function useCostMonth() {
  const [value, setValue] = useQueryState(
    "month",
    parseAsString.withDefault(currentMonth()),
  )
  const month = MONTH_PATTERN.test(value) ? value : currentMonth()
  return [month, (next: string) => setValue(next)] as const
}

/** US dollars, as OpenRouter and Polar report them. */
export function useUsd() {
  const format = useFormatter()
  return (value: number) =>
    format.number(value, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: value > 0 && value < 0.01 ? 4 : 2,
    })
}

export function useMonthLabel() {
  const format = useFormatter()
  return (month: string, style: "long" | "short" = "long") =>
    format.dateTime(monthRange(month).start, {
      month: style,
      year: style === "long" ? "numeric" : undefined,
      timeZone: "UTC",
    })
}

export function MonthPicker({
  month,
  onChange,
}: {
  month: string
  onChange: (month: string) => void
}) {
  const t = useTranslations("admin.costs")
  const label = useMonthLabel()
  const isCurrent = month >= currentMonth()
  return (
    <fieldset className="inline-flex items-center gap-1 rounded-md border bg-card p-0.5">
      <legend className="sr-only">{t("month")}</legend>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("previousMonth")}
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <ChevronLeftIcon />
      </Button>
      <span className="min-w-32 text-center font-medium text-body-sm">
        {label(month)}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("nextMonth")}
        disabled={isCurrent}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <ChevronRightIcon />
      </Button>
    </fieldset>
  )
}

/** A horizontal bar split by feature. */
export function FeatureBar({
  features,
  className,
}: {
  features: Array<{ feature: AiFeature; cost: number }>
  className?: string
}) {
  const t = useTranslations("admin.costs.features")
  const usd = useUsd()
  const total = features.reduce((sum, entry) => sum + entry.cost, 0)
  return (
    <div
      className={cn(
        "flex h-3 overflow-hidden rounded-full bg-muted",
        className,
      )}
      role="img"
      aria-label={features
        .filter((entry) => entry.cost > 0)
        .map((entry) => `${t(entry.feature)}: ${usd(entry.cost)}`)
        .join(", ")}
    >
      {total > 0 &&
        features.map((entry) =>
          entry.cost > 0 ? (
            <span
              key={entry.feature}
              className="block h-full"
              style={{
                width: `${(entry.cost / total) * 100}%`,
                background: FEATURE_COLORS[entry.feature],
              }}
            />
          ) : null,
        )}
    </div>
  )
}

/** Six months as columns: optional revenue (green) next to the costs by feature. */
export function MonthColumns({
  history,
  revenue,
  selected,
  onSelect,
}: {
  history: Array<{
    month: string
    features: Array<{ feature: AiFeature; cost: number }>
  }>
  revenue?: Record<string, { revenue: number }> | null
  selected: string
  onSelect?: (month: string) => void
}) {
  const usd = useUsd()
  const label = useMonthLabel()
  const totals = history.map((entry) =>
    entry.features.reduce((sum, feature) => sum + feature.cost, 0),
  )
  const max = Math.max(
    0.0001,
    ...totals,
    ...history.map((entry) => revenue?.[entry.month]?.revenue ?? 0),
  )

  return (
    <div className="flex h-48 items-end gap-2">
      {history.map((entry, index) => {
        const cost = totals[index] ?? 0
        const paid = revenue?.[entry.month]?.revenue
        return (
          <button
            key={entry.month}
            type="button"
            disabled={!onSelect}
            onClick={() => onSelect?.(entry.month)}
            aria-pressed={entry.month === selected}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-md p-1 hover:bg-accent disabled:hover:bg-transparent"
          >
            <span className="text-badge tabular-nums text-muted-foreground">
              {usd(paid ?? cost)}
            </span>
            <span className="flex h-32 w-full max-w-16 items-end justify-center gap-0.5">
              {paid !== undefined && (
                <span
                  className="w-1/2 rounded-t bg-emerald-500/80"
                  style={{ height: `${(paid / max) * 100}%` }}
                  title={usd(paid)}
                />
              )}
              <span
                className="flex w-1/2 flex-col-reverse overflow-hidden rounded-t"
                style={{ height: `${(cost / max) * 100}%` }}
                title={usd(cost)}
              >
                {entry.features.map((feature) =>
                  feature.cost > 0 ? (
                    <span
                      key={feature.feature}
                      className="block w-full"
                      style={{
                        height: `${(feature.cost / (cost || 1)) * 100}%`,
                        background: FEATURE_COLORS[feature.feature],
                      }}
                    />
                  ) : null,
                )}
              </span>
            </span>
            <span
              className={cn(
                "text-caption-sm text-muted-foreground",
                entry.month === selected && "font-semibold text-foreground",
              )}
            >
              {label(entry.month, "short")}
            </span>
            {paid !== undefined && paid > 0 && (
              <span className="text-badge tabular-nums text-muted-foreground">
                {Math.round((cost / paid) * 100)} %
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
