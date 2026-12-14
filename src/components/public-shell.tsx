import Link from "next/link"
import { getTranslations } from "next-intl/server"
import type React from "react"
import { LegalLinks } from "@/components/legal-links"
import { getSessionOnServer } from "@/lib/auth-utils"

/**
 * Shell for pages that must be readable without an account (legal pages,
 * pricing): brand (to the start page), a link into the app or to the sign-in,
 * content and the legal links.
 * They live outside `(dashboard)`. A Server Component.
 */
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const [t, tBrand, session] = await Promise.all([
    getTranslations("legal"),
    getTranslations("auth.layout"),
    getSessionOnServer(),
  ])

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" className="text-title-md">
          {tBrand("brand")}
        </Link>
        <Link
          href={session ? "/dashboard" : "/login"}
          className="text-body-sm underline underline-offset-4"
        >
          {t(session ? "back" : "signIn")}
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer>
        <LegalLinks />
      </footer>
    </div>
  )
}
