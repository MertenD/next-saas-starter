import { useMutation } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { useErrorMessage } from "@/hooks/use-error-message"
import { authClient } from "@/lib/auth-client"

/**
 * Re-sends the email verification link via Better Auth. Used by
 * `EmailVerificationBanner`, the account settings page, `/upgrade` and
 * `UpgradeButton` (the last two lead on to the checkout). The link leads to
 * `callbackURL` once the address is confirmed.
 */
export const useResendVerificationEmail = (
  callbackURL = "/settings?tab=account",
) => {
  const t = useTranslations("settings.account.verification")
  const getErrorMessage = useErrorMessage()

  return useMutation({
    mutationFn: async (email: string) => {
      const { data, error } = await authClient.sendVerificationEmail({
        email,
        callbackURL,
      })
      if (error) throw new Error(getErrorMessage(error))
      return data
    },
    onSuccess: () => {
      toast.success(t("resendSuccess"))
    },
    onError: (err) => toast.error(err.message),
  })
}
