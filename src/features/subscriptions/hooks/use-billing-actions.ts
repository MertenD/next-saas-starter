"use client"

import { useMutation } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { usePlausible } from "next-plausible"
import { toast } from "sonner"
import { PRO_CHECKOUT_SLUG } from "@/config/plans"
import type { PlausibleEvents } from "@/lib/analytics"
import { authClient } from "@/lib/auth-client"

/**
 * Starts the Polar checkout of the Pro plan (redirects the browser). Use it through
 * `UpgradeButton` or the `/upgrade` page, which also block unverified email addresses.
 */
export function useCheckout() {
  const t = useTranslations("billing.errors")
  const plausible = usePlausible<PlausibleEvents>()

  return useMutation({
    mutationFn: async (options: { returnUrl?: string } = {}) => {
      plausible("Upgrade Clicked")
      const { error } = await authClient.checkout({
        slug: PRO_CHECKOUT_SLUG,
        ...options,
      })
      if (error) throw new Error(error.message)
    },
    onError: () => toast.error(t("checkout")),
  })
}

/** Opens the Polar customer portal: payment method, invoices, cancel (redirects the browser). */
export function useBillingPortal() {
  const t = useTranslations("billing.errors")

  return useMutation({
    mutationFn: async () => {
      const { error } = await authClient.customer.portal()
      if (error) throw new Error(error.message)
    },
    onError: () => toast.error(t("portal")),
  })
}
