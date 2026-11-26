"use client"

import {
  CreditCardIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UserIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { parseAsStringEnum, useQueryState } from "nuqs"
import { SectionLayout } from "@/components/section-layout"
import PrivacySettings from "@/features/privacy/components/privacy-settings"
import AccountSettings from "@/features/settings/components/account-settings"
import GeneralSettings from "@/features/settings/components/general-settings"
import { BillingOverview } from "@/features/subscriptions/components/billing-overview"

const SECTION_IDS = ["account", "subscription", "privacy", "general"] as const
type SectionId = (typeof SECTION_IDS)[number]

type SettingsSectionsProps = {
  /** The data export card, a Server Component that the page passes through (client components cannot import it). */
  exportCard: React.ReactNode
}

/**
 * The settings sections. The selected one is the `?tab=` URL param, so links
 * such as `/settings?tab=subscription` open it directly. Without the param,
 * wide screens show the account section and narrow ones the list of sections.
 * To add a section: add its id, an entry below and its
 * `settings.sections.<id>` texts.
 */
export default function SettingsSections({
  exportCard,
}: SettingsSectionsProps) {
  const t = useTranslations("settings")
  const [activeId, setActiveId] = useQueryState(
    "tab",
    // A history entry per section, so the browser's back button returns to the list
    parseAsStringEnum<SectionId>([...SECTION_IDS]).withOptions({
      history: "push",
    }),
  )

  const text = (id: SectionId) => ({
    id,
    label: t(`sections.${id}.label`),
    description: t(`sections.${id}.description`),
  })

  return (
    <SectionLayout<SectionId>
      title={t("title")}
      activeId={activeId}
      getHref={(id) => (id ? `/settings?tab=${id}` : "/settings")}
      onSelect={setActiveId}
      sections={[
        { ...text("account"), icon: UserIcon, content: <AccountSettings /> },
        {
          ...text("subscription"),
          icon: CreditCardIcon,
          content: <BillingOverview />,
        },
        {
          ...text("privacy"),
          icon: ShieldCheckIcon,
          content: <PrivacySettings>{exportCard}</PrivacySettings>,
        },
        {
          ...text("general"),
          icon: SlidersHorizontalIcon,
          content: <GeneralSettings />,
        },
      ]}
    />
  )
}
