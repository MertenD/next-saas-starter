# Plans and Billing UI

Two plans: **Free** and **Pro**. The one thing Pro adds is the **AI chat**, without usage limits. This page covers how the app knows a user's plan, how to gate features, the reusable billing components, and how you could add another plan later. Polar setup and authentication are in [Auth & Billing](./auth-and-billing.md). Feature module: `src/features/subscriptions/`.

## Plans

| Plan | Price | What it unlocks |
|---|---|---|
| `free` | 0 | everything except the AI chat |
| `pro` | 19 USD / month | the AI chat on top, without usage limits |

`src/config/plans.ts` holds what the pricing table shows: price, feature list and highlight. The types are in `src/config/model/plan.ts`, names and texts in `messages/*.json` (namespace `billing`). The numbers are placeholders, replace them with yours.

The **price is only displayed**: Polar charges what the Polar product says, so keep both equal. A running subscription shows the amount Polar reports. The `features` list is **display only** too, it protects nothing (see [Gating a feature](#gating-a-feature)).

There are no usage limits. A Pro user can send as many AI messages as they like, and there is no rate limit either, so watch the costs at your AI provider.

## Which plan does a user have?

`getUserPlan(userId)` (`src/lib/auth-utils.ts`, request-cached) is the only place that decides it:

| Situation | Plan |
|---|---|
| Polar not configured | `BILLING_MOCK_PLAN`, default `pro` |
| Any active Polar subscription | `pro` |
| No Polar customer or no active subscription | `free` |
| Polar cannot be reached | `getUserPlan` throws |

Guards use `getEnforcedPlanId(userId)`, which turns that error into `free`: paid features are not given away while billing cannot be checked. The billing UI uses `getUserPlan` and shows an error with a retry button, so a paying user is not presented as free.

The plan is read live from Polar, nothing about subscriptions is stored locally.

### Trying the free plan without Polar

Set `BILLING_MOCK_PLAN=free` in `.env` and restart the dev server. The premium gating then behaves as on the free plan. Upgrade and portal buttons stay hidden, because there is nothing to buy. The variable is ignored as soon as Polar is configured.

## The Pro feature: AI chat

- **Server** (the protection): `POST /api/chat` answers `403` with `PRO_REQUIRED_ERROR` on the free plan, before any model call. Reconnecting to an answer that is already being generated is not gated.
- **UI:** the chat stays visible to free users. Sending a message, picking a suggestion, editing, regenerating and retrying open `UpgradeDialog` instead, and the typed text stays where it is. If the server refuses a request the UI let through (plan not loaded yet or cached), the dialog opens too.

## Gating a feature

**On the server**, which is what actually protects it:

```ts
// tRPC: only for Pro, throws FORBIDDEN on the free plan (ctx.planId is set)
myProFeature: premiumProcedure.mutation(async ({ ctx }) => {
  // ...
}),
```

| Where | Use |
|---|---|
| tRPC procedure | `premiumProcedure` |
| Page or Server Action | `requireAuthAndPremium()` (redirects to the subscription settings) |
| Route Handler | `requirePremiumUserFromRequest(req)` (throws `401` / `403`) |
| Anything else on the server | `isPaidPlan(await getEnforcedPlanId(userId))` |

**In the UI**, to show or hide things. This is only cosmetic:

```tsx
const { hasActiveSubscription } = useHasActiveSubscription() // undefined while unknown

if (hasActiveSubscription === false) return <UpgradeButton />
```

To keep a feature visible and sell it when someone tries to use it (like the AI chat), open the shared upgrade modal:

```tsx
const [upgradeOpen, setUpgradeOpen] = useState(false)
// in the action: if the plan is free, setUpgradeOpen(true) and stop
<UpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />
```

To show a new feature in the pricing table, extend `PlanFeature` (`src/config/model/plan.ts`), add it to `features` in `src/config/plans.ts` and add `billing.features.<name>` to `messages/*.json`.

## Components

All in `src/features/subscriptions/components/`. Build billing UI from these instead of writing new buttons.

| Component | What it does | Where it can be used |
|---|---|---|
| `BillingOverview` | Current plan with its actions and both plans, with loading and error state and an activation notice after a checkout | Dashboard (Settings > Subscription) |
| `CurrentPlanCard` | Plan, price, renewal or end date, upgrade and portal actions | Dashboard |
| `PricingTable`, `PricingCard`, `PlanFeatureList`, `PlanPrice` | The plans side by side, optional call to action through `renderAction` | Anywhere, Server and Client Components |
| `PlanBadge` | The plan name as a badge | Anywhere |
| `UpgradeDialog` | The upgrade modal: price and features of Pro with the upgrade button. Without Polar it says there is nothing to buy | Dashboard |
| `UpgradeButton` | Starts the Pro checkout, asks unverified users to verify first | Dashboard |
| `BillingPortalButton` | Opens the Polar customer portal (payment method, invoices, cancel) | Dashboard |

`UpgradeButton` and `BillingPortalButton` render nothing without Polar. "Dashboard" means the component needs `DashboardProvider`.

Hooks (`hooks/`): `useSubscription()` (plan and subscription), `useHasActiveSubscription()` (Pro or not), `useCheckout()`, `useBillingPortal()`.

`useSubscription()` stays pending until the page has hydrated, and no page prefetches the overview: the sidebar reads it too, so showing data any earlier causes a hydration mismatch (see [Data Fetching](./data-fetching.md#queries-read-outside-the-prefetching-page)).

## Pages

- **`/pricing`** (public): the pricing table for visitors. Signed-out visitors are sent to sign-up, signed-in ones to their settings. It is not linked from the app yet, link it from your landing page.
- **`/settings?tab=subscription`**: `BillingOverview`. Point `POLAR_SUCCESS_URL` to `/settings?tab=subscription&checkout=success`: the page then re-checks the plan every 3 seconds for about a minute until Polar reports the subscription.

## Adding another plan later

The app assumes exactly one paid plan: any active subscription means `pro`. For a second paid plan (say `ultra`):

1. `src/config/plans.ts`: add the id to `PLAN_IDS` and its values to `PLANS`, add `billing.plans.ultra` to `messages/*.json`, create the product in Polar.
2. Add a product id variable to `src/config/env.ts` and `.env.example`, and include it in `isPolarEnabled` (`src/lib/polar.ts`).
3. `src/lib/auth.ts`: register a second checkout product with its own slug. Let `useCheckout()` and `UpgradeButton` take the plan to buy.
4. `getUserPlan()`: decide the plan from the subscription's `productId`, and decide what an unknown product counts as. Keep the mapping from plan to product id in **one** server-side place that `auth.ts` uses too.
5. Revisit every use of `isPaidPlan()` and `premiumProcedure`: they mean "pro". Features that only some paid plans have need their own server check.
6. Users on a paid plan change plans in the customer portal, not through a second checkout. Check in the Polar sandbox that plan changes are enabled there.
7. `PricingTable` and the skeleton in `BillingOverview` have two columns.

## Not included

- **Usage limits** and usage-based billing.
- **Webhooks and a local subscription table.** Every plan check is a live Polar request (cached per request only), which counts against [Polar's API rate limits](https://polar.sh/docs/api-reference/2027-01/introduction). If you add webhooks, note that the installed Polar SDK is old: going by its code it verifies only the older signature scheme, so upgrade it first.
- **Per-organization plans.** Plans belong to a user.

## Start with Pro and the free preview

- `/signup?plan=pro` creates the account and leads to `/upgrade` (`src/app/upgrade/page.tsx`). With Resend configured (or in development) the user confirms the email first, the link comes back to `/upgrade`. Then the checkout opens. A paid checkout returns to `POLAR_SUCCESS_URL`, "back" to `/dashboard`. Without a session `/upgrade` goes through `/login?next=/upgrade`.
- On the free plan a Pro page shows `ProFeaturePreview` (`src/features/subscriptions/components/`) instead of the feature, see `AiChatPreview`. It is only an explanation, the gate stays on the server.

