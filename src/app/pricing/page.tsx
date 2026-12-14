import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { PublicShell } from "@/components/public-shell"
import { Button } from "@/components/ui/button"
import { PricingTable } from "@/features/subscriptions/components/pricing-table"
import { getSessionOnServer } from "@/lib/auth-utils"
import { navTitle } from "@/lib/page-metadata"

/** Public pricing page. Signed-in visitors buy and manage their plan in the settings. */
export default async function PricingPage() {
  const [session, t] = await Promise.all([
    getSessionOnServer(),
    getTranslations("billing"),
  ])

  return (
    <PublicShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-display-xl">{t("pricing.title")}</h1>
          <p className="mt-1 text-body-md text-muted-foreground">
            {t("pricing.description")}
          </p>
        </div>
        <PricingTable
          renderAction={(plan) => (
            <Button asChild variant={plan.highlighted ? "default" : "outline"}>
              <Link
                href={
                  session
                    ? "/settings?tab=subscription"
                    : plan.id === "pro"
                      ? "/signup?plan=pro"
                      : "/signup"
                }
              >
                {t(session ? "actions.managePlan" : "actions.getStarted")}
              </Link>
            </Button>
          )}
        />
      </div>
    </PublicShell>
  )
}

export const generateMetadata = () => navTitle("pricing")
