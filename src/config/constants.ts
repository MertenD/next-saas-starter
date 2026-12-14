import type { Locale } from "@/config/model/locale"

/** App-wide display name/description, used in page titles, metadata, and emails. */
export const APP_NAME = "SaaS Starter"
export const APP_DESCRIPTION = "A production-ready Next.js SaaS template"

/** Brand tone for icons, the browser bar and the social image (`--ring` in `globals.css`). */
export const THEME_COLOR = "#ff385c"

/** Shared pagination defaults/limits for any paginated list (tRPC list procedures, table hooks, etc.). */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  MIN_PAGE_SIZE: 1,
}

/** Locale used when the `ui-locale` cookie is missing or holds an unsupported value. */
export const DEFAULT_LOCALE: Locale = "en"
