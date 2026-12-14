"use client"

import { SparklesIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import type React from "react"
import { useState } from "react"
import { useDashboard } from "@/components/dashboard-context"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { useCheckout } from "@/features/subscriptions/hooks/use-billing-actions"
import { UPGRADE_PATH } from "@/features/subscriptions/model/pro-start"
import { useResendVerificationEmail } from "@/features/user/hooks/use-resend-verification-email"

type UpgradeButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick" | "children"
>

/**
 * The one "upgrade" button of the app: starts the checkout of the Pro plan. Users
 * with an unverified email get a dialog with a resend action instead (an
 * unverified account must not pay: receipts and account recovery would fail).
 * Renders nothing when Polar is not configured, there is nothing to buy then.
 * Only usable under `(dashboard)`.
 */
export function UpgradeButton({
  disabled,
  ...buttonProps
}: UpgradeButtonProps) {
  const t = useTranslations("billing")
  const { user, polarEnabled, emailEnabled } = useDashboard()
  const checkout = useCheckout()
  // The link of the new email confirms and opens the checkout right away
  const resend = useResendVerificationEmail(UPGRADE_PATH)
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false)

  if (!polarEnabled) return null

  return (
    <>
      <Button
        {...buttonProps}
        disabled={disabled || checkout.isPending}
        onClick={() => {
          // Without email there is no way to verify, so do not ask for it
          if (emailEnabled && !user.emailVerified) {
            setVerifyDialogOpen(true)
            return
          }
          checkout.mutate({})
        }}
      >
        {checkout.isPending ? <Spinner /> : <SparklesIcon />}
        {t("actions.upgrade", { plan: t("plans.pro.name") })}
      </Button>
      <Dialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("verifyDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("verifyDialog.description")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setVerifyDialogOpen(false)}
            >
              {t("verifyDialog.cancelButton")}
            </Button>
            <Button
              disabled={resend.isPending}
              onClick={() =>
                resend.mutate(user.email, {
                  onSuccess: () => setVerifyDialogOpen(false),
                })
              }
            >
              {resend.isPending && <Spinner />}
              {t("verifyDialog.resendButton")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
