"use client"

import { BotMessageSquareIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { ProFeaturePreview } from "@/features/subscriptions/components/pro-feature-preview"

/** The AI chat on the free plan: what it looks like and how to get it. */
export function AiChatPreview() {
  const t = useTranslations("demo.ai.preview")

  return (
    <ProFeaturePreview
      icon={<BotMessageSquareIcon aria-hidden className="size-5" />}
      title={t("title")}
      description={t("description")}
    >
      <div className="flex flex-col gap-2 rounded-md border bg-muted p-3 text-body-sm">
        <p className="self-end rounded-md bg-background px-3 py-2">
          {t("question")}
        </p>
        <p className="max-w-[85%] self-start rounded-md border bg-background px-3 py-2">
          {t("answer")}
        </p>
      </div>
    </ProFeaturePreview>
  )
}
