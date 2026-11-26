/**
 * The locales the app ships messages for (`messages/<locale>.json`). Single
 * source of truth for the server config (`src/i18n/request.ts`), the locale
 * cookie action (`src/app/actions/set-locale.ts`) and the language switcher.
 * To add a language: extend this list and add the matching messages file. The
 * default one is configured in `src/config/constants.ts`.
 */
export const SUPPORTED_LOCALES = ["en", "de"] as const

/** One of {@link SUPPORTED_LOCALES}. */
export type Locale = (typeof SUPPORTED_LOCALES)[number]

/** Type guard: narrows an arbitrary string (cookie value, user input) to a {@link Locale}. */
export function isSupportedLocale(value: string | undefined): value is Locale {
  return SUPPORTED_LOCALES.some((locale) => locale === value)
}
