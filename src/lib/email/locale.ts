import { DEFAULT_LOCALE } from "@/config/constants"
import { isSupportedLocale, type Locale } from "@/config/model/locale"

/**
 * The language of an email: the one saved for the user, else the one the app
 * shows in the browser that asked for it (the `ui-locale` cookie, then the
 * default, like `src/i18n/request.ts`). Used by the email hooks in
 * `src/lib/auth.ts`.
 */
export function getEmailLocale(
  userLocale: unknown,
  request: Request | undefined,
): Locale {
  if (typeof userLocale === "string" && isSupportedLocale(userLocale)) {
    return userLocale
  }

  const cookie = request?.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)ui-locale=([^;]*)/)?.[1]
  return isSupportedLocale(cookie) ? cookie : DEFAULT_LOCALE
}
