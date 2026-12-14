import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { LegalLinks } from "@/components/legal-links"
import { env } from "@/config/env"
import { DeleteAccountConfirmation } from "@/features/privacy/components/delete-account-confirmation"
import { getSessionOnServer } from "@/lib/auth-utils"

// Neither `(auth)` (for signed out users) nor `(dashboard)` (requires a
// session): after the deletion, and without a session, this page still shows
export default async function DeleteAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const [session, { token }, tBrand] = await Promise.all([
    getSessionOnServer(),
    searchParams,
    getTranslations("auth.layout"),
  ])

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-4">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="self-center font-medium">{tBrand("brand")}</div>
        <main>
          <DeleteAccountConfirmation
            token={typeof token === "string" ? token : undefined}
            email={session?.user.email ?? null}
            supportEmail={env.SUPPORT_EMAIL}
          />
        </main>
        <LegalLinks className="justify-center" />
      </div>
    </div>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("deleteAccount")
  return { title: t("confirm.title"), robots: { index: false } }
}
