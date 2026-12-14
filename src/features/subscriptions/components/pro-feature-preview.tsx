"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import type React from "react"
import { useDashboard } from "@/components/dashboard-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { UpgradeButton } from "@/features/subscriptions/components/upgrade-button"

/**
 * What a Pro area offers, shown in place of it on the free plan: the user gets
 * to know the whole app without being interrupted by dialogs. It only explains,
 * the feature is protected on the server. Only usable under `(dashboard)`.
 */
export function ProFeaturePreview({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode
  title: string
  description: string
  /** A static picture of the feature, hidden from screen readers. */
  children?: React.ReactNode
}) {
  const t = useTranslations("billing")
  const { polarEnabled } = useDashboard()

  return (
    <section className="mx-auto w-full max-w-2xl rounded-lg border bg-card p-4 md:p-6">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-title-md">
            {title}
            <Badge>{t("plans.pro.name")}</Badge>
          </h2>
          <p className="mt-1 text-body-sm text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      {children && (
        <div aria-hidden className="mt-5">
          {children}
        </div>
      )}

      <div className="mt-5">
        {polarEnabled ? (
          <div className="flex flex-wrap items-center gap-2">
            <UpgradeButton />
            <Button variant="ghost" asChild>
              <Link href="/pricing">{t("preview.comparePlans")}</Link>
            </Button>
          </div>
        ) : (
          <p className="text-body-sm text-muted-foreground">
            {t("currentPlan.billingDisabled")}
          </p>
        )}
      </div>
    </section>
  )
}
