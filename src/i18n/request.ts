import { cookies, headers } from "next/headers"
import { getRequestConfig } from "next-intl/server"
import { isSupportedLocale } from "@/config/model/locale"
import { getPreferredLocale } from "@/lib/preferred-locale"

/**
 * next-intl server config: resolves the active locale from the `ui-locale`
 * cookie (set by the language toggle, see `src/components/language-toggle.tsx`
 * and `src/app/actions/set-locale.ts`) and loads that locale's messages from
 * `messages/<locale>.json`. Supported locales live in `SUPPORTED_LOCALES`
 * (`src/config/model/locale.ts`). Without a valid cookie (first visit) the
 * browser's `Accept-Language` decides, see `getPreferredLocale`.
 */
export default getRequestConfig(async () => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()])
  const cookieLocale = cookieStore.get("ui-locale")?.value
  const locale = isSupportedLocale(cookieLocale)
    ? cookieLocale
    : getPreferredLocale(headerStore.get("accept-language"))
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  }
})
