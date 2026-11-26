"use client"

import { CreditCardIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import type React from "react"
import { useDashboard } from "@/components/dashboard-context"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useBillingPortal } from "@/features/subscriptions/hooks/use-billing-actions"

type BillingPortalButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick" | "children"
>

/**
 * Link into the Polar customer portal (payment method, invoices, cancel).
 * Renders nothing when Polar is not configured. Only usable under `(dashboard)`.
 */
export function BillingPortalButton({
  disabled,
  variant = "outline",
  ...buttonProps
}: BillingPortalButtonProps) {
  const t = useTranslations("billing.actions")
  const { polarEnabled } = useDashboard()
  const portal = useBillingPortal()

  if (!polarEnabled) return null

  return (
    <Button
      {...buttonProps}
      variant={variant}
      disabled={disabled || portal.isPending}
      onClick={() => portal.mutate()}
    >
      {portal.isPending ? <Spinner /> : <CreditCardIcon />}
      {t("manageBilling")}
    </Button>
  )
}
