import { DataExportCard } from "@/features/privacy/components/data-export-card"
import SettingsSections from "@/features/settings/components/settings-sections"
import { requireAuth } from "@/lib/auth-utils"
import { navTitle } from "@/lib/page-metadata"
import { HydrateClient, prefetch, trpc } from "@/trpc/server"

export default async function SettingsPage() {
  await requireAuth()
  // Awaited on purpose: with `useQuery` the server HTML must already contain the
  // data. Without it (or with a pending prefetch) the server renders the
  // skeleton while the client may already have data, e.g. from the persisted
  // query cache, which is a hydration mismatch. Every `useQuery` that a settings
  // section renders on load belongs here (the section comes from the URL, so any
  // of them can be the server-rendered one). The exception is the billing
  // overview: the sidebar reads it too, so `useSubscription` waits for the
  // browser and must not be prefetched here.
  await Promise.all([
    prefetch(trpc.user.me.queryOptions()),
    prefetch(trpc.privacy.sessions.queryOptions()),
  ])

  return (
    <div className="p-6">
      <HydrateClient>
        <SettingsSections exportCard={<DataExportCard />} />
      </HydrateClient>
    </div>
  )
}

export const generateMetadata = () => navTitle("settings")
