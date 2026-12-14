<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

@DESIGN.md

# AGENTS.md

This file provides guidance to AI coding agents (Claude Code and others) working in this repository. It covers the rules and conventions to follow while writing code. For full human-facing documentation, see [`docs/`](./docs/README.md).

## Documentation

Full docs live in [`docs/`](./docs/README.md) - also servable as a searchable site via `bun run docs:dev`:

- [Getting Started](./docs/getting-started.md) - local setup
- [Quick Reference](./docs/quick-reference.md) - existing utilities/hooks/helpers, check before writing a new one
- [Environment Variables](./docs/environment-variables.md) - every env var explained
- [Architecture](./docs/architecture.md) - stack, request flow, project structure, key files, tRPC procedure types
- [Features](./docs/features.md) - the feature-module pattern, existing demo features, adding a new one
- [Data Fetching](./docs/data-fetching.md) - client `useQuery`/`useMutation`, server `prefetch()` + hydration, direct `caller`
- [Database](./docs/database.md) - Prisma schema and migrations
- [Auth & Billing](./docs/auth-and-billing.md) - Better Auth, OAuth, Polar, premium gating
- [Plans & Billing UI](./docs/billing.md) - Free and Pro plan, feature gating, pricing page, billing components
- [Admin Area](./docs/admin.md) - roles, first admin, overview numbers, user management, ban/delete vs. Polar
- [GDPR (DSGVO)](./docs/gdpr.md) - data subject rights, data inventory, processors, going-live checklist
- [Background Jobs](./docs/background-jobs.md) - Inngest
- [Integrations](./docs/integrations.md) - AI, Redis, analytics, Sentry, PWA
- [Logging](./docs/logging.md) - structured logging (pino), request ids, what must never be logged
- [Testing](./docs/testing.md) - Vitest: running and writing tests, configuration, what is not set up yet
- [Service Worker](./docs/service-worker.md) - caching strategies, offline behavior, updates, privacy, debugging
- [Frontend](./docs/frontend.md) - UI components, design system, i18n, state management
- [Make It Yours](./docs/make-it-yours.md) - checklist for turning this template into a real product, separate from Getting Started
- [Deployment](./docs/deployment.md) - Docker production setup, pre-deploy checklist
- [Fresh VPS](./docs/deploy-fresh-vps.md) - server setup script (`deploy/server`), shared Traefik stack (`deploy/traefik`, `docker-compose.traefik.yml`), Postgres backups and restore. In `docker-compose.prod.yml` never publish a port without a `127.0.0.1:` prefix (Docker bypasses ufw)

Check the relevant page before implementing anything non-trivial - `docs/` is the source of truth, not this file.

## Design System

`DESIGN.md` defines the design system for this app (colors, typography, spacing, radii, elevation, and component specs) and **must be followed for every UI change** - new components, page layouts, and styling edits alike. Use its tokens (e.g. `{colors.primary}`, `{typography.body-md}`, `{rounded.md}`, `{spacing.lg}`) rather than inventing ad hoc colors, font sizes, or spacing values. If a needed pattern isn't covered by `DESIGN.md`, extend it consistently with the existing tokens/components instead of introducing a one-off style, and flag the gap to the user.

## UI States (Loading / Empty / Error / Content)

Every fetch (tRPC query, mutation, server-side data load - anything async) and every component that displays fetched or user-generated content **must implement all four states**. Never ship only the happy path.

1. **Content** - the normal populated state. The default case once data has loaded successfully and isn't empty.
2. **Loading** - shown while the request is in flight. Pick the treatment based on what's loading and how long it typically takes:
    - **Skeleton** (`@/components/ui/skeleton`) - default for structured content (lists, cards, tables) that has a known final layout; shape the skeleton to match it.
    - **Spinner** (`@/components/ui/spinner`) - short or unstructured loads: buttons mid-submit, small inline widgets, anything without a stable layout to skeleton.
    - **Progress bar** - long-running, determinate operations (uploads, multi-step background jobs) where percentage/step feedback is meaningful. Not installed yet - add with `bunx shadcn@latest add progress` before using.
3. **Empty** - the request succeeded but returned no data. Use `@/components/ui/empty` (`Empty`, `EmptyHeader`, `EmptyTitle`, `EmptyDescription`, `EmptyContent`) and always include a call to action (e.g. "Create your first project" button) - never render blank space or a bare "No data" string.
4. **Error** - the request failed (tRPC error, network error, etc.). Explain what went wrong in plain language and give the user something actionable to do - a "Try again" button wired to the query's `refetch()`/mutation retry when retrying is sensible, otherwise a concrete next step (e.g. "Contact support", "Go back").

With TanStack Query hooks (`useQuery`/`useSuspenseQuery` via `useTRPC()`), map states as: `isPending`/`isLoading` → Loading, `isError` → Error (use `refetch` for the retry action), `data` with empty array/null → Empty, otherwise → Content. All state variants must also follow `DESIGN.md`'s tokens (see Design System above) - no unstyled fallback states.

## Delete Confirmation

**Deleting anything must never happen directly off a click** - always confirm through a dialog first. Two reusable components exist for this; never build a one-off confirmation dialog inline:

- **`ConfirmDialog`** (`@/components/confirm-dialog`) - the standard "Are you sure?" dialog with Confirm/Cancel. Use for ordinary, low-stakes deletes (a post, a list item, anything easily recreated or recoverable).
- **`CriticalConfirmDialog`** (`@/components/critical-confirm-dialog`) - for destructive, hard-to-reverse actions (deleting an account, an organization, a production resource). The user must retype a confirmation string (e.g. the item's name) exactly before the confirm button enables - it's disabled otherwise.

Wire the mutation's `isPending` into the dialog's `isLoading` prop, and close the dialog from the mutation's `onSuccess` (the dialog does not auto-close on confirm). Pick `ConfirmDialog` by default; reach for `CriticalConfirmDialog` only when the action is genuinely hard to undo or affects more than the current record.

## Commands

```bash
bun run dev           # Start Next.js dev server (Turbopack)
bun run dev:all       # Start Next.js + Inngest in parallel (via mprocs) - alternative to the Docker Inngest service
bun run build         # Production build
bun run lint          # Run Biome linter
bun run format        # Format code with Biome
bun run typecheck     # TypeScript check (tsc --noEmit)
bun run test          # Unit tests (Vitest, files named *.test.ts under src/)
bun run test:watch    # Vitest in watch mode

bun run prisma:migrate        # Run DB migrations (dev)
bun run prisma:migrate-deploy # Deploy migrations (prod)
bun run prisma:generate       # Regenerate Prisma client after schema changes
bun run prisma:studio         # Open Prisma Studio UI
bun run db:seed               # Seed demo posts for existing users (prisma/seed.ts, optional SEED_USER_EMAIL)

bun run inngest:dev   # Start Inngest dev server locally (port 8288) - normally started via `docker compose up -d` instead (see docker-compose.yml)

bun run docs:dev      # Serve docs/ as a local VitePress site
bun run docs:build    # Build the docs site to docs/.vitepress/dist
```

Docs auto-deploy to GitHub Pages via `.github/workflows/docs.yml` on every push to `main` that touches `docs/**` (see `docs/.vitepress/config.mts` for the `base` path, which must match the repo name).

`.github/workflows/ci.yml` runs `lint`, `typecheck`, `test` and `build` on every push to `main` and every pull request; run the same four locally before committing. Tests use Vitest (config: `vitest.config.mts`, Node environment, no DOM setup yet), sit next to the code as `*.test.ts` and cover pure helpers only (log filters, `cn()`, auth error codes, pagination, locale detection and the like). The scripts run Vitest with `bun --bun`: on Windows ARM with an x64 Node, `bun install` only fetches Bun's architecture of Vite's native binding, so Vitest cannot start under Node there. Use `bun run test`, not `bun test` (that starts Bun's own runner).

Package hygiene: never add platform-specific packages (e.g. `@esbuild/win32-x64`, `@parcel/watcher-win32-*`) to `package.json`; they arrive through their parents' optional dependencies and break `bun install --frozen-lockfile` on Linux/Docker. `mprocs.log` is git-ignored. Biome checks only code and JSON: `biome.json` excludes `*.md`, `*.svg` and `*.css` (Biome 2.6 would otherwise reformat every doc table and flag the logo SVGs) and turns `organizeImports` off for the shadcn files in `src/components/ui`. If `bun run lint` passes locally but CI fails, check that the Biome binary matches `bun.lock` (on Windows ARM `node_modules/@biomejs/cli-win32-x64` can be stale; run `node_modules/@biomejs/cli-win32-arm64/biome.exe check`).

## Architecture

Full-stack Next.js app (App Router) with tRPC, PostgreSQL/Prisma, Better Auth, Polar (payments), Inngest (background jobs), Redis, Vercel AI SDK, next-intl (i18n), Plausible (analytics, optional), and Sentry (error tracking, optional, off without `NEXT_PUBLIC_SENTRY_DSN`). Full stack table, request flow, project structure, key files, and tRPC procedure types: [`docs/architecture.md`](./docs/architecture.md).

**Linting/formatting:** Biome (NOT ESLint/Prettier). Never reference or create ESLint config files.
**Path alias:** `@/*` maps to `./src/*`.

## Adding a New Feature

Every domain feature lives under `src/features/<feature>/` with a `schema/`, `server/`, `hooks/`, `components/`, `model/` subset. Full walkthrough with code snippets and a tour of existing features: [`docs/features.md`](./docs/features.md).

## Environment Variables

Copy `.env.example` to `.env`. Full reference for every variable (required vs. optional, defaults, where it's read): [`docs/environment-variables.md`](./docs/environment-variables.md).

## i18n

Supported locales: `en`, `de`. The locale lives in the `ui-locale` cookie and in `user.locale` (kept in sync by `LanguageToggle` and `LocaleSync`). Server: `getTranslations()` from `next-intl/server`. Client: `useTranslations()` from `next-intl`. Details: [`docs/frontend.md`](./docs/frontend.md#internationalization-next-intl).

## Database Migrations

`bun run prisma:migrate` (dev), `bun run prisma:generate`, `bun run prisma:migrate-deploy` (prod, runs automatically in the Docker entrypoint). Schema and models: [`docs/database.md`](./docs/database.md).

## Reusable UI pieces to check first

- **Emails:** build them with `src/lib/email/` (`templates.ts` with texts in `emails.*`, `layout.ts`), never with inline HTML elsewhere. Pass `text` to `sendEmail()` too. The delete account email links to `/delete-account`, keep its subscription notice in line with `deletePolarCustomer()`.
- **Leading back after sign-in:** `getReturnPath()` / `loginUrlReturningTo()` (`src/features/auth/utils/return-path.ts`). Only pages in `RETURN_PATHS` are followed, never redirect to an unchecked `next`.

- **List pages** (header, search, pagination, loading/empty/error): use `src/components/entity-components.tsx` (`PageHeader`, `EntityContainer`, `EntitySearch`, `EntityPagination`, `EmptyView`, `NoResultsView`, `ErrorView`) and `useEntitySearch` instead of building new ones. Reference: `src/features/demo/pagination` ([docs](./docs/demos/pagination.md)), which also shows the server-prefetch pattern (`params-loader` -> `prefetch` -> `HydrateClient` -> client `useQuery` with the same `queryOptions()`).
- **LLM / Markdown text:** `MarkdownContent` (`src/components/markdown-content.tsx`). It lazy-loads `markdown-renderer.tsx` (react-markdown, remark-gfm, rehype-highlight; code blocks have a copy button); never import the renderer directly. Copy buttons: `CopyButton` (`src/components/copy-button.tsx`), small circular icon buttons: `IconActionButton`.
- **Pages with sub-sections:** use `SectionLayout` (`src/components/section-layout.tsx`, see `settings-sections.tsx`) instead of a tab bar: side navigation on wide containers, list and detail view on narrow ones. It switches by container query; content inside such a page must size itself by container (`@container`) too, not by viewport breakpoints.
- **Route loading/error:** `src/app/loading.tsx` (spinner, covers the session-blocking dashboard layout), `src/app/(dashboard)/loading.tsx` (skeleton) and `src/app/(dashboard)/error.tsx` (`ErrorView` + `retry`). This Next.js version passes `retry` (not `reset`) to `error.tsx`.
- **OAuth buttons:** `OAuthButtons` (`src/features/auth/oauth-buttons.tsx`); only render providers returned by `getEnabledOAuthProviders()` (`src/lib/oauth-providers.ts`). A new provider must be added in both places and in `src/lib/auth.ts`.
- **Service worker / PWA:** `public/sw.js` is hand-written (no `next-pwa`, it does not support Turbopack). Bump its `VERSION` when changing caching rules (details: `docs/service-worker.md`). Call `clearPwaPageCache()` (`src/lib/pwa.ts`) wherever a session is ended.
- **Sign-out:** always use `useSignOut()` (`src/features/auth/hooks/use-sign-out.ts`), never `authClient.signOut` directly. It also clears the React Query cache and its IndexedDB copy (`clearPersistedQueryCache()` in `src/trpc/client.tsx`). It also clears the AI chat demo's stored chat and live `Chat` object (`clearChatSession()`, `src/features/demo/ai/model/chat-session.ts`). Query keys holding user-specific data that are not tRPC keys must include the user id. Bump `PERSIST_BUSTER` in `src/trpc/client.tsx` when query keys or cached data shapes change.
- **API route handlers** under `src/app/api/` (other than `auth`, `inngest`, `trpc`, `pwa-icon`) must authenticate with `getSessionOnServer()` and return `401` without a session; validate bodies with `safeParse` and return `400`, never let `parse` throw. Never persist or echo payment data (see the booking store's `partialize`).
- **Logging (see `docs/logging.md`):** server code logs through `createLogger("<module>")` from `@/lib/logging/logger`, never `console` (Biome `noConsole`; only browser code and the seed script are exempt). Call it as `log.error({ err: error, userId }, "Constant message")`: errors only in `err`, variable values only in fields, ids only (no names, emails, inputs, prompts). Do not replace the allow-list error serializer with pino's default. Filter rules live in `src/lib/logging/redaction.ts`; every change needs a case in its test, one for what must be removed and one for harmless text that must stay. Wrap every new Route Handler under `src/app/api/` in `withRequestLogging()` and call `setLogUserId()` (`@/lib/logging/context`) once the session is known; tRPC procedures are covered by `baseProcedure`. Inside Inngest functions use the `logger` argument (quiet during replays); only errors, numbers, booleans and `*Id` strings of its object survive. `runId`/`eventId`/`userId` of a run and an `Events sent` line per sent event come from `src/inngest/logging.ts`, do not log them by hand. Events about a user carry their id as `data.userId`; it is the only payload field that may be read into the logs. `src/proxy.ts` only assigns `x-request-id`, never put auth there. `src/lib/logging/logger.ts` must not import `@/config/env`. The files in `src/lib/logging/` are imported directly, never add an `index.ts` there (`proxy.ts` must not pull in pino).
- **Dashboard data:** client components under `(dashboard)` read the current user and the billing flag from `useDashboard()` (`src/components/dashboard-context.tsx`, filled by the layout on the server), never from `authClient.useSession()` or an extra tRPC query. After mutating the user, call `router.refresh()`. Pages that `prefetch()` must wrap their client subtree in their own `HydrateClient` and `await` the prefetch when the client reads it with `useQuery` (a not-awaited prefetch renders the loading state on the server while the client hydrates with data: hydration mismatch). Only `useSuspenseQuery` inside `<Suspense>` may skip the `await`. A query that is also read outside the prefetching `HydrateClient` (sidebar, app shell) must instead render as pending until `useHydrated()` (`src/hooks/use-hydrated.ts`) is true and must not be prefetched, because the browser can have its data before it hydrates (see `useSubscription`). Default: `await prefetch()` + `useQuery` for fast queries; no-`await` + `useSuspenseQuery` + `<Suspense>` only for slow queries next to content that should not wait (decision guide with examples: `docs/data-fetching.md`, section "Which variant do I use?").
- **Page auth:** every page under `(dashboard)` calls `await requireAuth()` (or `requireAdmin()`) as its first statement, before any prefetch. The check in `(dashboard)/layout.tsx` is not enough: Next.js does not re-render layouts on client-side navigation, so a device whose session was revoked or expired could keep navigating between pages.
- **Server session and billing checks:** use `getSessionOnServer()` and, for billing, `getEnforcedPlanId()` / `getUserPlan()` / `getPolarCustomerState()` (both request-cached, `src/lib/auth-utils.ts`) instead of calling `auth.api.getSession` or the Polar client directly. Scope ownership in the Prisma `where` (`{ id, userId }`) instead of read-then-check. Sidebar and nav `<Link>`s keep the default prefetch (no `prefetch` prop).
- **Memoization and component identity:** never declare a component inside another component (it remounts on every render; see `NavLink` in `app-sidebar.tsx`). The React Compiler is enabled (`reactCompiler: true` in `next.config.ts`), so do not write `useMemo`/`useCallback` for render performance: it memoizes values (e.g. a Zod schema built from translated messages inside a form component) and callbacks automatically. Constant objects that never depend on props or state (e.g. react-markdown `components`) still live at module level. Use `"use no memo"` in a component only to opt out when the compiler breaks something. Subscribe to form fields with `useWatch`, not `form.watch()`, and to Zustand state through narrow selectors (see `use-booking-wizard.ts`). Per-item components rendered in streaming lists use `memo`.
- **Static, translation-only components** (no state, no handlers) are Server Components using `getTranslations()`, not `"use client"` (see `how-it-works-card.tsx`). Sidebar open/closed state is the `sidebar_state` cookie (read in the dashboard layout, owned by `SidebarProvider`); there is no global UI store.
- **Dates, numbers, locales:** format with next-intl's `useFormatter()`/`getFormatter()` (never `toLocaleDateString()` or a hardcoded `Intl.*("en-US")`) and store timestamps as `Date`. Supported locales come from `SUPPORTED_LOCALES` in `src/config/model/locale.ts`, never from a local list. Load errors use `ErrorView`, empty lists use `Empty` with a call to action, loading uses `Skeleton`; icon-only buttons need an `aria-label`; page-internal navigation uses `<Link>` (via `Button asChild`), not `router.push`.
- **Inngest in production:** Inngest runs signed in production (`INNGEST_EVENT_KEY`/`INNGEST_SIGNING_KEY`, required by `src/config/env.ts`); `src/inngest/client.ts` must not force `isDev`, and the prod compose file publishes Inngest on `127.0.0.1` only.
- **Plans and billing UI (see `docs/billing.md`):** there are exactly two plans, `free` and `pro`, and the only thing `pro` adds is the AI chat, without usage limits (`POST /api/chat` answers `403` `PRO_REQUIRED_ERROR`; every UI action that calls the model opens `UpgradeDialog` for free users). Do not gate anything else unless asked. Do not add usage limits, counters or more plans unless asked. Price and feature list live in `src/config/plans.ts` (types: `src/config/model/plan.ts`); the feature list is display only. Gate paid features on the server with `premiumProcedure`, `requireAuthAndPremium()` or `isPaidPlan(await getEnforcedPlanId(userId))`; the UI check (`useHasActiveSubscription()`) is only cosmetic. Never inspect Polar subscriptions elsewhere to decide access. Build billing UI from `src/features/subscriptions/components/` (`UpgradeButton` is the only way to start a checkout, `UpgradeDialog` is the upgrade modal for a Pro feature that stays visible).
- **Type tokens and `cn()`:** a new `--text-*` token in `globals.css` must also be added to `FONT_SIZES` in `src/lib/utils.ts`, otherwise `tailwind-merge` treats it as a color and silently drops classes (`src/lib/utils.test.ts` checks this).
- **Roles and admin area:** the role lives on `user.role` (`USER_ROLES`, `isAdminRole()`, `isOwnerRole()` in `src/config/model/role.ts`, Better Auth admin plugin). `owner` comes only from `OWNER_EMAILS` (verified email, synced at sign-in by `syncOwnerRole()` in `src/lib/auth.ts`, a removed owner becomes `user`), `admin` is appointed in the admin UI; owners and admins have the same permissions and `isAdminRole()` is true for both. Everything under `/admin` is guarded twice: `requireAdmin()` at the top of each page and `adminProcedure` for every `trpc.admin.*` procedure (never `protectedProcedure`); hiding the sidebar link is not security. Admin mutations must refuse self-targets (`assertNotSelf`) and owner targets (`assertNotOwner`), and deleting a user removes the Polar customer first (cancels subscriptions, no refund), see `docs/admin.md`. Never promote on sign-up alone and never make `owner` assignable in the UI.
- **Personal data (GDPR, see `docs/gdpr.md`):** any new table with user data must hang on `User` with `onDelete: Cascade`, be added to `buildUserDataExport()` (`src/features/privacy/server/export.ts`) and to the data inventory in `docs/gdpr.md`. A new external service that receives personal data must be cleaned up when a user is deleted (`beforeDelete`/`afterDelete` in `src/lib/auth.ts` via `src/lib/user-data.ts`, which the admin delete action shares), shown in the privacy policy page (`src/app/(legal)/privacy/page.tsx`) and listed in the processors table. Inngest events carry user ids only, never emails or names. Never log personal data or one-time links in production, never call `Sentry.setUser` with an email or name, and keep Sentry Session Replay off unless consent is wired up. Users delete their account only through Settings > Privacy (email-confirmed `deleteUser`); never delete a user row directly.
- **Config layout:** `src/config/*.ts` holds the values someone adjusts for their product (`constants.ts`, `plans.ts`, `legal.ts`, plus `env.ts` and `sentry.ts` for the environment). Types, schemas, fixed lists and helpers go into `src/config/model/` (one file per topic). Model files never import values from the config files (`import type` is fine, e.g. a type derived from a configured list) and read no `@/config/env`; import each name from the file that defines it, without re-exports.
- **Config and infrastructure:** `next.config.ts` sets conservative security headers (no `script-src`; a full CSP needs per-request nonces) and `poweredByHeader: false`. Inngest events are the `InngestEvents` `as const` object (no TS `enum`); the Inngest image in the compose files is pinned and must match `inngest-cli` in `package.json`. The Docker runner stage runs as the `bun` user with a `HEALTHCHECK`; `.dockerignore` must not exclude `bun.lock`. Sentry trace sampling is 10% in production by default and configurable with `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` (one helper, `getTracesSampleRate()` in `src/config/sentry.ts`, used by all three inits; a Docker build arg like the DSN), and AI prompts/outputs are recorded only with `SENTRY_RECORD_AI_DATA=1`. `tsconfig.json` has `noUncheckedIndexedAccess`: handle `undefined` from array/record index access instead of asserting.
- **Start page:** `/` (`src/app/page.tsx`, `src/features/landing/`) is a minimal public page leading into sign-up, sign-in and "Start with Pro" (`/signup?plan=pro` -> `/upgrade`), see `docs/billing.md`. Signed-in users are redirected to `/dashboard`.
- **AI calls:** use `aiModel()` and record every request with `recordAiUsage()` (feature in `AI_FEATURES`, see `docs/admin.md`). Failures reach the client as a code from `src/config/model/ai-error.ts` (`toAiErrorCode()`), never the provider's text.
- **UI extras:** dark mode comes from the `.dark` tokens (`next-themes`, Settings > General), check new UI in both. A list without a search hit shows `NoResultsView`, not `EmptyView`. Full-height pages mark their root `data-fill-viewport` and use `useFitAboveKeyboard()`. The app mark is `src/config/brand.ts`.
- **Page titles, social image, primary contrast:** every page exports `generateMetadata` using `navTitle()`/`authTitle()` (`src/lib/page-metadata.ts`); the root layout's title template adds the app name. `src/app/opengraph-image.tsx` is the social preview. `bg-primary` is `#e00b41` (white text 4.9:1, AA); the lighter brand tone `#ff385c` fails with white (3.5:1), so use it only where no text sits on it (logo, ring, charts, theme color). The font variables live on `<html>` and `<body>` has `font-sans`, so Inter actually applies. `AppShell` renders a mobile-only top bar with `SidebarTrigger` (the sidebar is an off-canvas sheet below `md`); keep it when changing the shell.
- **README screenshots:** `docs/public/screenshots/{dashboard,posts,ai-chat,background-jobs,pagination,login,settings,admin-overview,admin-users}.png` (2x, 1440x900, no dev overlays, no verify banner) are shown as a titled grid in `README.md`. Retake the affected ones after larger visual changes to those pages or the shell, and keep the grid text in sync; do not add more, they go stale. The two `admin-*` shots are taken while signed in as a throwaway admin account on the local dev app (delete it afterwards); real names and emails (the owner's especially) are replaced by `example.test` ones in the screenshot, never publish a real address. Without Polar configured the overview shows the "Billing is not configured" state, retake it with the Polar sandbox variables set to show revenue tiles. The tech stack table in `README.md` puts a local 18px SVG directly before every technology name (rows with several technologies get one icon each), from `docs/public/icons/` (Simple Icons, black or white ones recolored gray `#7d8590` so they read on light and dark themes; Lucide for Payments, Background Jobs and i18n, which have no brand icon); add a matching icon when adding a row.
- **Layout landmarks:** `SidebarInset` already renders the page's `<main>`; pages and shared page containers must use `<div>`/`<section>`, never a second `<main>`.
- **Sentry:** config files are `sentry.*.config.ts`, `src/instrumentation*.ts`, `src/app/global-error.tsx`. `withSentryConfig` is imported from `@sentry/nextjs/config` (v11). Never call `Sentry.init` without a DSN guard (a disabled init still patches `fetch`). Client-side `NEXT_PUBLIC_*` values must also be passed as Docker build args (see `Dockerfile`).
- **`global-error.tsx`** renders without the i18n provider: its texts come from the `globalError` namespace in `messages/*.json`, imported directly.

## Additional Rules

- Try not to use any.
- When implementing something new, look in the existing codebase and check if there's already a component, hook, or utility that does what you need. Reuse instead of reinventing.
- Keep it simple - avoid overengineering. If a feature can be implemented with a simple component and a few hooks, don't introduce unnecessary abstractions or patterns.
- Use TypeScript types and Zod schemas for validation. Avoid using `any` or untyped data structures.
- Never use em dashes (—) anywhere, in code, comments, docs, or prose - always use a regular hyphen (-) instead.
- Don't use semicolons in TypeScript/JavaScript code, including import lines. I prefer a semicolon-free style. Only use semicolons where required by the language (e.g., for `for` loops). Enforced via Biome's `javascript.formatter.semicolons: "asNeeded"` in `biome.json` - run `bun run format` to apply it (it strips semicolons your editor's auto-import may add).

## Code Comments

Central, reusable code - `src/lib/*`, `src/trpc/*`, `src/config/*`, `src/inngest/*`, shared hooks/stores (`src/hooks`, `src/stores`), shared non-`ui/` components, and reusable feature-level utils (URL-state param builders, wizard stores, auth/subscription hooks, etc.) - should carry a `/** ... */` doc comment above each exported function/value explaining its purpose, non-obvious behavior, and where it's consumed. Do not add this for shadcn components under `components/ui/`, and don't add per-line or per-demo comments for one-off demo business logic (e.g. the mock CRUD routers under `src/features/demo/*/server`) unless a specific line is genuinely non-obvious. Always in English, no em dashes.
