import { useTranslations } from "next-intl"
import { PASSWORD_MIN_LENGTH } from "@/config/model/password"
import { isExplainedAuthError } from "@/features/auth/model/auth-errors"

type ErrorLike = { message?: string; status?: number; code?: string }

/**
 * Returns a function that turns a Better Auth / fetch error into text that is
 * safe to show to users and never empty, in the interface language:
 * - Known Better Auth codes (and ours, `EXPLAINED_AUTH_ERRORS`) get their own
 *   text from `common.errors.auth`, Better Auth's messages are English only.
 * - Too many attempts (429) say so.
 * - Server errors (status >= 500, e.g. the database is down) get the generic
 *   message instead of technical text like "Internal Server Error".
 * - Anything else shows the server's message, or the generic one when it is
 *   empty (Better Auth's `error.message` is empty when the body isn't JSON).
 * Used by the auth forms and the Better Auth mutation hooks.
 */
export function useErrorMessage() {
  const t = useTranslations("common.errors")

  return (error?: ErrorLike | null) => {
    if (isExplainedAuthError(error?.code))
      return t(`auth.${error.code}`, { min: PASSWORD_MIN_LENGTH })
    if (error?.status === 429) return t("tooManyRequests")
    if (error?.status && error.status >= 500) return t("generic")
    return error?.message?.trim() || t("generic")
  }
}
