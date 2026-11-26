import type { PLAN_IDS } from "@/config/plans"

/**
 * The types of the pricing plans. The plans and their values are configured in
 * `src/config/plans.ts`. The import above is type only: this file must not use
 * values from there.
 */

/** One of {@link PLAN_IDS}. */
export type PlanId = (typeof PLAN_IDS)[number]

/** A line in a plan's feature list (translated as `billing.features.*`). */
export type PlanFeature = "basics" | "everythingInFree" | "aiChat"

/** One pricing plan, as configured in `src/config/plans.ts`. */
export type Plan = {
  id: PlanId
  /**
   * List price shown on the pricing table. Keep it equal to the Polar product,
   * Polar is what actually charges. `amount` is in cents.
   */
  price: { amount: number; currency: string; interval: "month" | "year" }
  /** What the pricing table lists. Display only, it does not protect anything. */
  features: PlanFeature[]
  /** Visually highlighted on the pricing table. */
  highlighted: boolean
}

/**
 * Error message of a Route Handler that refuses a request because it needs the
 * Pro plan (`403`), so the client can recognize it and offer the upgrade.
 */
export const PRO_REQUIRED_ERROR = "PRO_REQUIRED"

/** Whether a plan is the paid one. */
export function isPaidPlan(planId: PlanId) {
  return planId === "pro"
}
