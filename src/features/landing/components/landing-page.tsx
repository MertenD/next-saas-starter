import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { LegalLinks } from "@/components/legal-links"
import { Button } from "@/components/ui/button"
import { APP_DESCRIPTION, APP_NAME } from "@/config/constants"
import { PricingTable } from "@/features/subscriptions/components/pricing-table"
import { isPolarEnabled } from "@/lib/polar"

/**
 * A deliberately bare start page: it only leads into sign-in, sign-up and
 * "Start with Pro". Replace it with your own marketing page.
 */
export async function LandingPage() {
  const t = await getTranslations("landing")

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-12 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <span className="text-title-md">{APP_NAME}</span>
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">{t("signIn")}</Link>
        </Button>
      </header>

      <main className="flex flex-1 flex-col gap-12">
        <section className="flex flex-col items-center gap-4 pt-8 text-center">
          <h1 className="text-display-xl">{t("title", { app: APP_NAME })}</h1>
          <p className="text-body-md text-muted-foreground">
            {APP_DESCRIPTION}
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild>
              <Link href="/signup">{t("startFree")}</Link>
            </Button>
            {/* Nothing to buy without Polar */}
            {isPolarEnabled && (
              <Button asChild variant="outline">
                <Link href="/signup?plan=pro">{t("startPro")}</Link>
              </Button>
            )}
          </div>
        </section>

        <PricingTable
          renderAction={(plan) => {
            const pro = plan.id === "pro" && isPolarEnabled
            return (
              <Button
                asChild
                variant={plan.highlighted ? "default" : "outline"}
              >
                <Link href={pro ? "/signup?plan=pro" : "/signup"}>
                  {t(pro ? "startPro" : "startFree")}
                </Link>
              </Button>
            )
          }}
        />
      </main>

      <footer>
        <LegalLinks />
      </footer>
    </div>
  )
}
