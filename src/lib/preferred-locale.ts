import { DEFAULT_LOCALE } from "@/config/constants"
import { isSupportedLocale, type Locale } from "@/config/model/locale"

/** The first supported language of an `Accept-Language` header, by weight. */
export function getPreferredLocale(acceptLanguage: string | null): Locale {
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag = "", ...params] = entry.trim().split(";")
      const q = params.find((p) => p.trim().startsWith("q="))
      return {
        language: tag.split("-")[0]?.toLowerCase(),
        weight: q ? Number(q.trim().slice(2)) : 1,
      }
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight)

  for (const { language } of wanted) {
    if (isSupportedLocale(language)) return language
  }
  return DEFAULT_LOCALE
}
