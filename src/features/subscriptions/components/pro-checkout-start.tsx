"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useCheckout } from "@/features/subscriptions/hooks/use-billing-actions"
import {
  CHECKOUT_RETURN_PATH,
  UPGRADE_PATH,
} from "@/features/subscriptions/model/pro-start"
import { useResendVerificationEmail } from "@/features/user/hooks/use-resend-verification-email"

/**
 * The `/upgrade` page: opens the checkout right away, or first asks to confirm
 * the email address (whose link comes back here). Leaving for the app is
 * always possible.
 */
export function ProCheckoutStart({
  email,
  needsVerification,
}: {
  email: string
  needsVerification: boolean
}) {
  const t = useTranslations("billing.proStart")

  return (
    <Card>
      {needsVerification ? <VerifyFirst email={email} /> : <OpenCheckout />}
      <CardContent className="pt-0 text-center text-body-sm">
        <Link href="/dashboard" className="underline underline-offset-4">
          {t("later")}
        </Link>
      </CardContent>
    </Card>
  )
}

function OpenCheckout() {
  const t = useTranslations("billing.proStart")
  const checkout = useCheckout()
  const started = useRef(false)
  const open = () => checkout.mutate({ returnUrl: CHECKOUT_RETURN_PATH })

  // Once: the sign-up promised to go on to the payment
  // biome-ignore lint/correctness/useExhaustiveDependencies: run once on mount
  useEffect(() => {
    if (started.current) return
    started.current = true
    open()
  }, [])

  return (
    <CardHeader className="text-center">
      <CardTitle>{t("title")}</CardTitle>
      <CardDescription>
        {checkout.isError ? t("failed") : t("redirecting")}
      </CardDescription>
      <div className="mt-4 flex justify-center">
        {checkout.isError ? (
          <Button onClick={open}>{t("retry")}</Button>
        ) : (
          <Spinner className="size-6 text-primary" />
        )}
      </div>
    </CardHeader>
  )
}

function VerifyFirst({ email }: { email: string }) {
  const t = useTranslations("billing.proStart")
  const resend = useResendVerificationEmail(UPGRADE_PATH)

  return (
    <CardHeader className="text-center">
      <CardTitle>{t("verifyTitle")}</CardTitle>
      <CardDescription>{t("verifyDescription", { email })}</CardDescription>
      <div className="mt-4 flex flex-col gap-2">
        <Button
          variant="outline"
          disabled={resend.isPending}
          onClick={() => resend.mutate(email)}
        >
          {resend.isPending && <Spinner />}
          {t("resend")}
        </Button>
        {/* A full load reads the confirmed address from a fresh session */}
        <Button asChild variant="ghost">
          <a href={UPGRADE_PATH}>{t("verified")}</a>
        </Button>
      </div>
    </CardHeader>
  )
}
