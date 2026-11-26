import { useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { isPaidPlan, type PlanId } from "@/config/model/plan"

/** The name of a plan as a badge, filled for paid plans. */
export function PlanBadge({
  planId,
  className,
}: {
  planId: PlanId
  className?: string
}) {
  const t = useTranslations("billing.plans")

  return (
    <Badge
      variant={isPaidPlan(planId) ? "default" : "secondary"}
      className={className}
    >
      {t(`${planId}.name`)}
    </Badge>
  )
}
