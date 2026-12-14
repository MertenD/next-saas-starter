import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { APP_NAME } from "@/config/constants"
import { isPaidPlan } from "@/config/model/plan"
import { loginUrlReturningTo } from "@/features/auth/utils/return-path"
import { ProCheckoutStart } from "@/features/subscriptions/components/pro-checkout-start"
import { UPGRADE_PATH } from "@/features/subscriptions/model/pro-start"
import { getEnforcedPlanId, getSessionOnServer } from "@/lib/auth-utils"
import { isPolarEnabled } from "@/lib/polar"
import { isResendEnabled } from "@/lib/resend"

/**
 * After a sign-up through "Start with Pro", and the link of its confirmation
 * email: straight to the payment. Outside `(dashboard)`, so it can lead
 * through the sign-in and back (`/login?next=`) and shows nothing but this.
 */
export default async function UpgradePage() {
  const session = await getSessionOnServer()
  if (!session) redirect(loginUrlReturningTo(UPGRADE_PATH))

  const { user } = session
  // Nothing to buy without Polar, Pro users have it already
  if (!isPolarEnabled || isPaidPlan(await getEnforcedPlanId(user.id))) {
    redirect("/dashboard")
  }

  // Without email there is no way to verify, so do not ask for it
  const emailEnabled = isResendEnabled || process.env.NODE_ENV !== "production"

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/dashboard" className="self-center font-medium">
          {APP_NAME}
        </Link>
        <ProCheckoutStart
          email={user.email}
          needsVerification={emailEnabled && !user.emailVerified}
        />
      </div>
    </main>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("billing.proStart")
  return { title: t("title") }
}
