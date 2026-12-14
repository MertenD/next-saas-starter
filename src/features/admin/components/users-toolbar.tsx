"use client"

import { useTranslations } from "next-intl"
import { EntitySearch } from "@/components/entity-components"
import {
  MonthPicker,
  useCostMonth,
} from "@/features/admin/components/ai-costs/cost-ui"
import { useAdminUsersParams } from "@/features/admin/hooks/use-admin-users-params"
import { useEntitySearch } from "@/hooks/use-entity-search"

export function UsersToolbar() {
  const t = useTranslations("admin.users")
  const [params, setParams] = useAdminUsersParams()
  const [month, setMonth] = useCostMonth()
  const { searchValue, onSearchChange } = useEntitySearch({
    params,
    setParams: (next) => setParams(next),
  })

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <EntitySearch
        value={searchValue}
        onChange={onSearchChange}
        placeholder={t("searchPlaceholder")}
      />
      {/* The month of the cost columns */}
      <MonthPicker month={month} onChange={setMonth} />
    </div>
  )
}
