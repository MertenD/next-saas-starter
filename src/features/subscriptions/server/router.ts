import { getUserPlan } from "@/lib/auth-utils"
import { createTRPCRouter, protectedProcedure } from "@/trpc/init"

export const subscriptionRouter = createTRPCRouter({
  /**
   * The signed-in user's plan and running subscription, for the billing UI.
   * Powers `useSubscription`. Fails when Polar cannot be reached, so the UI
   * shows its error state instead of presenting a paying user as free.
   */
  overview: protectedProcedure.query(({ ctx }) =>
    getUserPlan(ctx.auth.user.id),
  ),
})
