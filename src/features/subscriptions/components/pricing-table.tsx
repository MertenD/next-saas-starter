import { CheckIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type React from "react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Plan } from "@/config/model/plan"
import { PLAN_IDS, PLANS } from "@/config/plans"
import { cn } from "@/lib/utils"

/** What a plan includes, from its `features` in `src/config/plans.ts`. */
export function PlanFeatureList({ plan }: { plan: Plan }) {
  const t = useTranslations("billing.features")

  return (
    <ul className="flex flex-col gap-3">
      {plan.features.map((feature) => (
        <li key={feature} className="flex items-start gap-2 text-body-sm">
          <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t(feature)}
        </li>
      ))}
    </ul>
  )
}

/** The list price of a plan with its interval, e.g. "$19 per month". */
export function PlanPrice({ plan }: { plan: Plan }) {
  const t = useTranslations("billing.pricing")
  const format = useFormatter()

  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-display-xl">
        {format.number(plan.price.amount / 100, {
          style: "currency",
          currency: plan.price.currency,
          maximumFractionDigits: plan.price.amount % 100 === 0 ? 0 : 2,
        })}
      </span>
      <span className="text-body-sm text-muted-foreground">
        {t("perInterval", { interval: plan.price.interval })}
      </span>
    </p>
  )
}

type PricingCardProps = {
  plan: Plan
  /** Marks the card as the user's plan. */
  isCurrent?: boolean
  /** Call to action at the bottom of the card. */
  action?: React.ReactNode
}

/** One plan: name, price, what it includes and a call to action. */
export function PricingCard({ plan, isCurrent, action }: PricingCardProps) {
  const t = useTranslations("billing")

  return (
    <Card className={cn("h-full", plan.highlighted && "border-foreground")}>
      <CardHeader>
        <CardTitle className="flex min-h-7 items-center justify-between gap-2">
          <h3 className="text-display-sm">{t(`plans.${plan.id}.name`)}</h3>
          {isCurrent ? (
            <Badge variant="outline">{t("pricing.current")}</Badge>
          ) : (
            plan.highlighted && (
              <Badge variant="secondary">{t("pricing.recommended")}</Badge>
            )
          )}
        </CardTitle>
        <CardDescription>{t(`plans.${plan.id}.description`)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-6 px-6">
        <PlanPrice plan={plan} />
        <PlanFeatureList plan={plan} />
      </CardContent>
      {action && <CardFooter className="px-6 *:w-full">{action}</CardFooter>}
    </Card>
  )
}

type PricingTableProps = {
  currentPlanId?: Plan["id"]
  /** The call to action per plan, differs between the public page and the app. */
  renderAction?: (plan: Plan) => React.ReactNode
}

/**
 * Both plans side by side, rendered from `src/config/plans.ts`. Has no
 * `"use client"` on purpose: it works in Server Components (public pricing
 * page, a landing page) and in client components (settings tab).
 */
export function PricingTable({
  currentPlanId,
  renderAction,
}: PricingTableProps) {
  return (
    <div className="@container">
      <div className="grid @xl:grid-cols-2 gap-4">
        {PLAN_IDS.map((planId) => (
          <PricingCard
            key={planId}
            plan={PLANS[planId]}
            isCurrent={planId === currentPlanId}
            action={renderAction?.(PLANS[planId])}
          />
        ))}
      </div>
    </div>
  )
}
