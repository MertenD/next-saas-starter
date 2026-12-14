"use client"

import { useTranslations } from "next-intl"
import { useTheme } from "next-themes"
import { useId } from "react"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { THEMES } from "@/config/model/theme"
import { useHydrated } from "@/hooks/use-hydrated"

/** Light, dark or following the device. Stored on this device only. */
export default function AppearanceCard() {
  const t = useTranslations("settings.general.appearance")
  const { theme, setTheme } = useTheme()
  // The stored choice is only known in the browser
  const hydrated = useHydrated()
  const id = useId()

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
        <CardTitle id={id}>{t("title")}</CardTitle>
        <Select
          value={hydrated ? theme : undefined}
          onValueChange={setTheme}
          disabled={!hydrated}
        >
          <SelectTrigger className="w-48" aria-labelledby={id}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {THEMES.map((entry) => (
              <SelectItem key={entry} value={entry}>
                {t(entry)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
    </Card>
  )
}
