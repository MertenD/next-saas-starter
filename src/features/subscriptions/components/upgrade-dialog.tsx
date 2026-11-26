"use client"

import { useTranslations } from "next-intl"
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
import { PLANS } from "@/config/plans"
import {
  PlanFeatureList,
  PlanPrice,
} from "@/features/subscriptions/components/pricing-table"
import { UpgradeButton } from "@/features/subscriptions/components/upgrade-button"

type UpgradeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * The upgrade modal: what Pro costs and includes, with the button that starts
 * the checkout. Open it when a user on the free plan tries to use a Pro
 * feature (see the AI chat demo). It only explains and sells, the feature
 * itself must be protected on the server. Without Polar it says that there is
 * nothing to buy. Only usable under `(dashboard)`.
 */
export function UpgradeDialog({ open, onOpenChange }: UpgradeDialogProps) {
  const t = useTranslations("billing")
  const { polarEnabled } = useDashboard()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("upgradeDialog.title")}</DialogTitle>
          <DialogDescription>
            {t("upgradeDialog.description")}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <PlanPrice plan={PLANS.pro} />
          <PlanFeatureList plan={PLANS.pro} />
          {!polarEnabled && (
            <p className="text-body-sm text-muted-foreground">
              {t("currentPlan.billingDisabled")}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("upgradeDialog.cancelButton")}
          </Button>
          <UpgradeButton />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
