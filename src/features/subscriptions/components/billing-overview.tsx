"use client"

import { CheckCircle2Icon } from "lucide-react"
import { useTranslations } from "next-intl"
import { parseAsString, useQueryState } from "nuqs"
import { useDashboard } from "@/components/dashboard-context"
import { ErrorView } from "@/components/entity-components"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { isPaidPlan } from "@/config/model/plan"
import { CurrentPlanCard } from "@/features/subscriptions/components/current-plan-card"
import { PricingTable } from "@/features/subscriptions/components/pricing-table"
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription"

/**
 * The complete billing UI: the current plan with its actions and the plans to
 * compare, with loading and error states. Rendered in Settings > Subscription.
 * After a checkout (`?checkout=success`, see `POLAR_SUCCESS_URL`) it keeps
 * checking until Polar reports the new subscription.
 */
export function BillingOverview() {
  const t = useTranslations("billing")
  const { polarEnabled } = useDashboard()
  const [checkout] = useQueryState("checkout", parseAsString)
  const afterCheckout = polarEnabled && checkout === "success"

  const { data, isError, refetch } = useSubscription({
    waitForUpgrade: afterCheckout,
  })

  // With data from an earlier request, a failed refresh keeps showing it
  if (!data && isError) {
    return <ErrorView message={t("errors.load")} onRetry={() => refetch()} />
  }

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-44 w-full rounded-md" />
        <div className="@container">
          <div className="grid @xl:grid-cols-2 gap-4">
            <Skeleton className="h-72 w-full rounded-md" />
            <Skeleton className="h-72 w-full rounded-md" />
          </div>
        </div>
      </div>
    )
  }

  const { planId, subscription } = data
  const paid = isPaidPlan(planId)

  return (
    <div className="flex flex-col gap-6">
      {afterCheckout && (
        <Alert>
          {paid ? <CheckCircle2Icon /> : <Spinner />}
          <AlertTitle>
            {t(paid ? "checkout.activeTitle" : "checkout.pendingTitle")}
          </AlertTitle>
          <AlertDescription>
            {t(
              paid
                ? "checkout.activeDescription"
                : "checkout.pendingDescription",
            )}
          </AlertDescription>
        </Alert>
      )}
      <CurrentPlanCard planId={planId} subscription={subscription} />
      <section className="flex flex-col gap-4">
        <h2 className="text-display-sm">{t("pricing.title")}</h2>
        <PricingTable currentPlanId={planId} />
      </section>
    </div>
  )
}
