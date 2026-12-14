"use client"

import { CreditCardIcon, LogOutIcon, SettingsIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { useDashboard } from "@/components/dashboard-context"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useSignOut } from "@/features/auth/hooks/use-sign-out"
import { PlanBadge } from "@/features/subscriptions/components/plan-badge"
import { UpgradeButton } from "@/features/subscriptions/components/upgrade-button"
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription"
import { cn } from "@/lib/utils"

export default function UserInfoCard() {
  const signOut = useSignOut()
  const { user } = useDashboard()
  const t = useTranslations("auth.userInfo")
  const tSidebar = useTranslations("sidebar")
  const inSettings = usePathname().startsWith("/settings")
  const { setOpenMobile } = useSidebar()
  const { data: subscription, isPending } = useSubscription()

  const displayName = user.name.split("@")[0] ?? user.name
  const avatarImage = user.image ?? undefined

  return (
    <div className="rounded-lg border bg-linear-to-br from-chart-1/10 to-chart-2/10 p-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={avatarImage} />
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
              {displayName[0]?.toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="text-sm font-semibold">{displayName}</p>
            {subscription ? (
              <PlanBadge planId={subscription.planId} />
            ) : (
              isPending && <Skeleton className="mt-1 h-4 w-12" />
            )}
          </div>
        </div>

        <div className="space-y-1">
          {subscription?.planId === "free" && (
            <UpgradeButton
              variant="ghost"
              size="sm"
              className="h-8 w-full justify-start gap-2 px-2 text-xs font-medium"
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-8 w-full justify-start gap-2 px-2 text-xs font-medium",
              inSettings && "bg-accent",
            )}
            asChild
          >
            <Link
              href="/settings"
              aria-current={inSettings ? "page" : undefined}
              onClick={() => setOpenMobile(false)}
            >
              <SettingsIcon className="h-4 w-4" />
              {tSidebar("nav.settings")}
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-full justify-start gap-2 px-2 text-xs font-medium"
            asChild
          >
            <Link href="/settings?tab=subscription">
              <CreditCardIcon className="h-4 w-4" />
              {t("billingLabel")}
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-full justify-start gap-2 px-2 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={signOut}
          >
            <LogOutIcon className="h-4 w-4" />
            {t("logoutLabel")}
          </Button>
        </div>
      </div>
    </div>
  )
}
