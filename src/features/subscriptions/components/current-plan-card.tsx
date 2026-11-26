"use client"

import { useFormatter, useTranslations } from "next-intl"
import { useDashboard } from "@/components/dashboard-context"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { isPaidPlan, type PlanId } from "@/config/model/plan"
import { BillingPortalButton } from "@/features/subscriptions/components/billing-portal-button"
import { PlanBadge } from "@/features/subscriptions/components/plan-badge"
import { UpgradeButton } from "@/features/subscriptions/components/upgrade-button"
import type { ActiveSubscription } from "@/lib/auth-utils"

type CurrentPlanCardProps = {
  planId: PlanId
  subscription: ActiveSubscription | null
}

/**
 * The user's plan with price, renewal or end date and the matching actions:
 * upgrade on the free plan, billing portal whenever Polar is configured.
 */
export function CurrentPlanCard({
  planId,
  subscription,
}: CurrentPlanCardProps) {
  const t = useTranslations("billing")
  const format = useFormatter()
  const { polarEnabled } = useDashboard()
  const endsOrRenewsAt = subscription?.currentPeriodEnd
  const date = endsOrRenewsAt
    ? format.dateTime(endsOrRenewsAt, { dateStyle: "medium" })
    : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <h2>{t("currentPlan.title")}</h2>
          <PlanBadge planId={planId} />
        </CardTitle>
        <CardDescription>
          {polarEnabled
            ? t(`plans.${planId}.description`)
            : t("currentPlan.billingDisabled")}
        </CardDescription>
      </CardHeader>
      {subscription && (
        <CardContent className="space-y-1 px-6 text-body-sm">
          <p>
            {t("currentPlan.price", {
              price: format.number(subscription.amount / 100, {
                style: "currency",
                currency: subscription.currency.toUpperCase(),
              }),
              interval: subscription.interval,
            })}
            {subscription.isTrial && ` (${t("currentPlan.trial")})`}
          </p>
          {date && (
            <p className="text-muted-foreground">
              {subscription.cancelAtPeriodEnd
                ? t("currentPlan.endsOn", { date })
                : t("currentPlan.renewsOn", { date })}
            </p>
          )}
        </CardContent>
      )}
      {polarEnabled && (
        <CardFooter className="flex-wrap gap-2 px-6">
          {!isPaidPlan(planId) && <UpgradeButton />}
          <BillingPortalButton />
        </CardFooter>
      )}
    </Card>
  )
}
