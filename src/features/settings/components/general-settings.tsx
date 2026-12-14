"use client"

import { useTranslations } from "next-intl"
import { LanguageToggle } from "@/components/language-toggle"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import AppearanceCard from "@/features/settings/components/appearance-card"

export default function GeneralSettings() {
  const t = useTranslations("settings.general")

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("language.label")}</CardTitle>
        </CardHeader>
        <CardContent>
          <LanguageToggle />
        </CardContent>
      </Card>
      <AppearanceCard />
    </div>
  )
}
