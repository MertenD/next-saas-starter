"use client"

import { useQuery } from "@tanstack/react-query"
import { isPaidPlan } from "@/config/model/plan"
import { useHydrated } from "@/hooks/use-hydrated"
import { useTRPC } from "@/trpc/client"

/** How often the plan is re-checked after a checkout, and for how many checks. */
const UPGRADE_POLL_MS = 3000
const UPGRADE_MAX_CHECKS = 20

/**
 * The signed-in user's plan and running subscription
 * (`trpc.subscription.overview`). The one source for all billing UI, so the
 * sidebar and the settings always agree. `waitForUpgrade` re-checks every few seconds (about a minute at most)
 * while the plan is still `free`, for the return from a checkout.
 *
 * Always pending during hydration, and not prefetched by any page: it is read
 * in the sidebar, which the server renders without data, while the browser may
 * have some before it hydrates (persisted cache, data streamed by a
 * prefetch). Rendering that would be a hydration mismatch.
 */
export function useSubscription({ waitForUpgrade = false } = {}) {
  const trpc = useTRPC()
  const hydrated = useHydrated()
  const query = useQuery({
    ...trpc.subscription.overview.queryOptions(),
    refetchInterval: (query) =>
      waitForUpgrade &&
      query.state.data?.planId === "free" &&
      query.state.dataUpdateCount < UPGRADE_MAX_CHECKS
        ? UPGRADE_POLL_MS
        : false,
  })
  const { refetch } = query

  if (!hydrated) {
    return { data: undefined, isPending: true, isError: false, refetch }
  }
  return {
    data: query.data,
    isPending: query.isPending,
    isError: query.isError,
    refetch,
  }
}

/**
 * The standard client-side premium check: whether the user is on a paid plan.
 * Without Polar the server decides (everyone is `pro` unless
 * `BILLING_MOCK_PLAN` says otherwise). `undefined` while loading or when
 * billing cannot be reached. Use it to show or hide premium UI; access is
 * enforced by the server guards.
 */
export function useHasActiveSubscription() {
  const { data, isPending, isError, refetch } = useSubscription()
  return {
    hasActiveSubscription: data ? isPaidPlan(data.planId) : undefined,
    isLoading: isPending,
    isError,
    refetch,
  }
}
