import type { Session, User } from "better-auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { env } from "@/config/env"
import { isPaidPlan, type PlanId } from "@/config/model/plan"
import { isAdminRole } from "@/config/model/role"
import { auth } from "@/lib/auth"
import { createLogger } from "@/lib/logging/logger"
import { isPolarEnabled, polarClient } from "@/lib/polar"
import { isPolarNotFound } from "@/lib/user-data"

const log = createLogger("billing")

/**
 * Reads the current session without redirecting; returns `null` when
 * unauthenticated. Wrapped in `React.cache()` so a layout and its page (or any
 * other server code in the same request) share a single session lookup. All
 * guards below build on it.
 */
export const getSessionOnServer = cache(async () => {
  return auth.api.getSession({
    headers: await headers(),
  })
})

/**
 * The Polar customer state (subscriptions, entitlements) of a user, or `null`
 * when Polar isn't configured. Wrapped in `React.cache()` so every guard that
 * checks the subscription during one request (layout, page, tRPC procedures
 * run during SSR prefetch) shares a single Polar API call. Rejects when the
 * Polar API call fails; callers decide whether that means "deny" or "error".
 */
export const getPolarCustomerState = cache(async (userId: string) => {
  if (!isPolarEnabled || !polarClient) return null
  return polarClient.customers.getStateExternal({ externalId: userId })
})

/** The running subscription behind a paid plan, as the billing UI shows it. */
export type ActiveSubscription = {
  /** What Polar charges per interval, in cents. */
  amount: number
  currency: string
  interval: string
  currentPeriodEnd: Date | null
  /** The user canceled: the plan stays until `currentPeriodEnd` and does not renew. */
  cancelAtPeriodEnd: boolean
  isTrial: boolean
}

/**
 * The plan of a user, the single server-side answer to "what may this user
 * do?". Request-cached. Used by the billing UI and, through
 * {@link getEnforcedPlanId}, by every premium guard.
 *
 * - Polar not configured: everyone gets `BILLING_MOCK_PLAN` (default `pro`,
 *   local dev / mock mode; `free` lets you try the free plan without Polar).
 * - An active Polar subscription: `pro`. Otherwise (also without a Polar
 *   customer): `free`.
 * - A failing Polar call is thrown.
 */
export const getUserPlan = cache(
  async (
    userId: string,
  ): Promise<{ planId: PlanId; subscription: ActiveSubscription | null }> => {
    if (!isPolarEnabled) {
      return { planId: env.BILLING_MOCK_PLAN, subscription: null }
    }

    const customer = await getPolarCustomerState(userId).catch(
      (error: unknown) => {
        if (isPolarNotFound(error)) return null
        throw error
      },
    )
    const current = customer?.activeSubscriptions[0]

    return {
      planId: current ? "pro" : "free",
      subscription: current
        ? {
            amount: current.amount,
            currency: current.currency,
            interval: current.recurringInterval,
            currentPeriodEnd: current.currentPeriodEnd,
            cancelAtPeriodEnd: current.cancelAtPeriodEnd,
            isTrial: current.status === "trialing",
          }
        : null,
    }
  },
)

/**
 * The plan to enforce access with. Like {@link getUserPlan}, but a failing
 * Polar call counts as `free`: paid features are never given away because
 * billing cannot be checked.
 */
export async function getEnforcedPlanId(userId: string): Promise<PlanId> {
  try {
    return (await getUserPlan(userId)).planId
  } catch (error) {
    log.error(
      { err: error, userId },
      "Could not load the plan, using the free plan",
    )
    return "free"
  }
}

/**
 * Server Component / Server Action guard: resolves the current session from
 * request headers and redirects to `/login` if there isn't one. Call this at
 * the top of any protected page or layout instead of manually reading
 * `auth.api.getSession`.
 */
export const requireAuth = async () => {
  const session = await getSessionOnServer()

  if (!session) {
    redirect("/login")
  }

  return session
}

/**
 * Server-side guard that additionally requires a paid plan. Redirects to
 * `/login` when unauthenticated, or to `nonPremiumRedirectUrl` (default: the
 * subscription tab, where the user can upgrade) on the free plan. See
 * {@link getUserPlan} for the behavior without Polar.
 */
export const requireAuthAndPremium = async (
  nonPremiumRedirectUrl = "/settings?tab=subscription",
) => {
  const session = await getSessionOnServer()

  if (!session) {
    redirect("/login")
  }

  if (!isPaidPlan(await getEnforcedPlanId(session.user.id))) {
    redirect(nonPremiumRedirectUrl)
  }

  return session
}

/**
 * Server Component guard for the admin area: redirects to `/login` without a
 * session and to `/dashboard` when the user is not an admin. Used by
 * `src/app/(dashboard)/admin/layout.tsx`; API calls are guarded separately by
 * `adminProcedure` (`src/trpc/init.ts`).
 */
export const requireAdmin = async () => {
  const session = await requireAuth()

  if (!isAdminRole(session.user.role)) {
    redirect("/dashboard")
  }

  return session
}

/**
 * Inverse of {@link requireAuth}: redirects already-authenticated users away
 * from auth-only pages (login, signup, ...) back to `/dashboard`.
 */
export const requireUnauth = async () => {
  const session = await getSessionOnServer()

  if (session) {
    redirect("/dashboard")
  }

  return session
}

/**
 * Route Handler variant of {@link requireAuthAndPremium}: throws a `Response`
 * (401/403) instead of redirecting, since Route Handlers can't use Next.js
 * navigation redirects. Use this inside `route.ts` handlers that need to
 * gate access behind an active subscription (e.g. API endpoints called from
 * client code rather than rendered directly).
 */
export async function requirePremiumUserFromRequest(_req: Request): Promise<{
  session: Session
  user: User
}> {
  const session = await getSessionOnServer()

  if (!session) {
    throw new Response("Unauthorized", { status: 401 })
  }

  if (!isPaidPlan(await getEnforcedPlanId(session.user.id))) {
    throw new Response("Premium required", { status: 403 })
  }

  return session
}
