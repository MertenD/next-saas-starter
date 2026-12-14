import { TriangleAlertIcon } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { hasLegalPlaceholders } from "@/config/legal"

/** Warns on the legal pages while `config/legal.ts` holds example values. */
export async function LegalPlaceholderNotice() {
  if (!hasLegalPlaceholders()) return null
  const t = await getTranslations("legal.placeholder")

  return (
    <Alert variant="destructive">
      <TriangleAlertIcon />
      <AlertTitle>{t("title")}</AlertTitle>
      <AlertDescription>{t("description")}</AlertDescription>
    </Alert>
  )
}
