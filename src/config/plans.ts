import type { Plan, PlanId } from "@/config/model/plan"

/** Every plan id. */
export const PLAN_IDS = ["free", "pro"] as const

/** Short name under which the Pro product is registered with the Polar checkout. */
export const PRO_CHECKOUT_SLUG = "pro"

/**
 * The two pricing plans: `free`, and `pro`, which adds the AI chat (without
 * usage limits). Set here what the pricing table shows. Names, descriptions and
 * features are translated in `messages/*.json` (namespace `billing`).
 *
 * Safe to import from client code (no env access). The Polar product behind
 * `pro` comes from `POLAR_PRODUCT_ID`. How billing works: `docs/billing.md`.
 */
export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    price: { amount: 0, currency: "USD", interval: "month" },
    features: ["basics"],
    highlighted: false,
  },
  pro: {
    id: "pro",
    price: { amount: 1900, currency: "USD", interval: "month" },
    features: ["everythingInFree", "aiChat"],
    highlighted: true,
  },
}
