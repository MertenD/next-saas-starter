"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  LogInIcon,
  type LucideIcon,
  Trash2Icon,
} from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import type React from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { loginUrlReturningTo } from "@/features/auth/utils/return-path"
import { clearChatSession } from "@/features/demo/ai/model/chat-session"
import {
  DELETE_ACCOUNT_PATH,
  type DeletionFailure,
  getDeletionFailure,
} from "@/features/privacy/model/account-deletion"
import { authClient } from "@/lib/auth-client"
import { clearPwaPageCache } from "@/lib/pwa"
import { clearPersistedQueryCache } from "@/trpc/client"

const NEW_LINK_URL = "/settings?tab=privacy"

function StatusCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Card aria-live="polite">
      <CardHeader className="justify-items-center text-center">
        <Icon className="mb-2 size-10 text-muted-foreground" aria-hidden />
        <CardTitle className="text-display-sm">
          <h1>{title}</h1>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardFooter className="flex-col gap-2">{children}</CardFooter>
    </Card>
  )
}

type Props = {
  token: string | undefined
  /** The signed in account, `null` without a session. */
  email: string | null
  supportEmail: string | undefined
}

/**
 * The page behind the link in the account deletion email: asks once more,
 * deletes, and says what happened. Opening it changes nothing, so a mail
 * scanner following the link cannot use it up.
 */
export function DeleteAccountConfirmation({
  token,
  email,
  supportEmail,
}: Props) {
  const t = useTranslations("deleteAccount")
  const queryClient = useQueryClient()

  const deletion = useMutation({
    mutationFn: async (deletionToken: string) => {
      const { error } = await authClient.deleteUser({ token: deletionToken })
      if (error) return getDeletionFailure(error)

      // The account is gone, nothing of it should stay in this browser
      clearPwaPageCache()
      clearChatSession()
      queryClient.removeQueries()
      await clearPersistedQueryCache()
      return "deleted" as const
    },
  })

  /** "Write to us" with the support address, if one is configured. */
  const contactSupport = supportEmail
    ? t.rich("support", {
        email: supportEmail,
        link: (chunks) => (
          <a
            href={`mailto:${supportEmail}?subject=${encodeURIComponent(t("supportSubject"))}`}
            className="inline-block max-w-full break-words font-medium underline underline-offset-4"
          >
            {chunks}
          </a>
        ),
      })
    : null

  // A rejected request (offline) is a failure like any other
  const result: "deleted" | DeletionFailure | undefined = deletion.isError
    ? "failed"
    : deletion.data

  if (result === "deleted") {
    return (
      <StatusCard
        icon={CircleCheckIcon}
        title={t("deleted.title")}
        description={t("deleted.description")}
      >
        <Button asChild variant="outline" className="w-full">
          <a href="/signup">{t("deleted.action")}</a>
        </Button>
      </StatusCard>
    )
  }

  if (!email || result === "signedOut") {
    // Signing in leads back here, so the link in the email is needed only once
    const loginUrl = token
      ? loginUrlReturningTo(
          `${DELETE_ACCOUNT_PATH}?${new URLSearchParams({ token })}`,
        )
      : "/login"
    return (
      <StatusCard
        icon={LogInIcon}
        title={t("signedOut.title")}
        description={t("signedOut.description")}
      >
        <Button asChild className="w-full">
          <Link href={loginUrl}>{t("signedOut.action")}</Link>
        </Button>
      </StatusCard>
    )
  }

  if (!token || result === "invalidLink" || result === "billing") {
    const kind = result === "billing" ? "billing" : "invalidLink"
    return (
      <StatusCard
        icon={CircleAlertIcon}
        title={t(`${kind}.title`)}
        description={
          kind === "billing" ? (
            <>
              {t("billing.description")}{" "}
              {contactSupport ?? t("billing.contactImprint")}
            </>
          ) : (
            t("invalidLink.description")
          )
        }
      >
        <Button asChild className="w-full">
          <Link href={NEW_LINK_URL}>{t("newLink")}</Link>
        </Button>
      </StatusCard>
    )
  }

  return (
    <Card>
      <CardHeader className="justify-items-center text-center">
        <Trash2Icon className="mb-2 size-10 text-destructive" aria-hidden />
        <CardTitle className="text-display-sm">
          <h1>{t("confirm.title")}</h1>
        </CardTitle>
        <CardDescription>{t("confirm.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-center text-body-sm">
        <p className="break-words">{t("confirm.signedInAs", { email })}</p>
        {result === "failed" && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">{t("confirm.failed")}</p>
            {contactSupport && (
              <p className="text-muted-foreground">{contactSupport}</p>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button
          type="button"
          variant="destructive"
          className="w-full"
          disabled={deletion.isPending}
          onClick={() => deletion.mutate(token)}
        >
          {deletion.isPending && <Spinner />}
          {t("confirm.action")}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/dashboard">{t("confirm.cancel")}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
