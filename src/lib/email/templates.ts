import { createTranslator } from "next-intl"
import { APP_NAME } from "@/config/constants"
import type { Locale } from "@/config/model/locale"
import { renderEmailHtml, renderEmailText } from "@/lib/email/layout"
import de from "../../../messages/de.json"
import en from "../../../messages/en.json"

const MESSAGES = { de, en } satisfies Record<Locale, unknown>

export type EmailTemplateParams = {
  locale: Locale
  appUrl: string
  /** The one-time link behind the button. */
  url: string
  name?: string | null
}

/**
 * The first name to greet with. The name is chosen at sign-up, possibly by
 * someone who entered another person's address, so only a plain word gets into
 * the email: no links or sentences that mail clients would show as ours.
 */
export function greetingName(name: string | null | undefined) {
  const first = name?.trim().split(/\s+/)[0]
  return first && /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? first : undefined
}

function buildEmail(
  kind: "verify" | "resetPassword" | "deleteAccount",
  { locale, appUrl, url, name }: EmailTemplateParams,
) {
  const t = createTranslator({
    locale,
    messages: MESSAGES[locale],
    namespace: "emails",
  })
  const values = { app: APP_NAME }
  const firstName = greetingName(name)

  const content = {
    locale,
    appUrl,
    preview: t(`${kind}.preview`),
    title: t(`${kind}.title`, values),
    greeting: firstName
      ? t("common.greeting", { name: firstName })
      : t("common.greetingNoName"),
    intro: t(`${kind}.intro`),
    // What `deletePolarCustomer` does, change the texts together with it
    notice:
      kind === "deleteAccount"
        ? {
            title: t("deleteAccount.subscriptionTitle"),
            paragraphs: [
              t("deleteAccount.subscriptionText"),
              t("deleteAccount.subscriptionTip"),
            ],
          }
        : undefined,
    button: {
      label: t(`${kind}.button`),
      url,
      tone:
        kind === "deleteAccount" ? ("danger" as const) : ("primary" as const),
    },
    closing: t(`${kind}.closing`),
    note: t(`${kind}.note`),
    reason: t(`${kind}.reason`, values),
    tagline: t("common.tagline"),
    fallback: t("common.fallback"),
    privacy: t("common.privacy"),
    imprint: t("common.imprint"),
  }

  return {
    subject: t(`${kind}.subject`, values),
    html: renderEmailHtml(content),
    text: renderEmailText(content),
  }
}

/** Sent at sign-up (and on request from the banner), so it also welcomes. */
export const verifyEmail = (params: EmailTemplateParams) =>
  buildEmail("verify", params)

/** The link to choose a new password. */
export const resetPasswordEmail = (params: EmailTemplateParams) =>
  buildEmail("resetPassword", params)

/** The link to `/delete-account`, with what happens to a subscription. */
export const deleteAccountEmail = (params: EmailTemplateParams) =>
  buildEmail("deleteAccount", params)
