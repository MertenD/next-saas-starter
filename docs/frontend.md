# Frontend

## Component library

UI primitives come from [shadcn/ui](https://ui.shadcn.com) (Radix UI + Tailwind CSS v4), installed into `src/components/ui/`:

accordion, alert, alert-dialog, avatar, badge, breadcrumb, button, button-group, card, checkbox, collapsible, command, dialog, dropdown-menu, empty, field, form, input, input-group, item, kbd, label, pagination, popover, select, separator, sheet, sidebar, skeleton, sonner, spinner, switch, table, tabs, textarea, tooltip

Add more with `bunx shadcn@latest add <component>`.

Beyond `ui/`, `src/components/` also has: `app-shell.tsx` (the dashboard layout shell wrapping the sidebar), `app-sidebar.tsx` (sidebar nav content), `language-toggle.tsx` (i18n switcher), and the two confirm dialogs below.

## Design system

Colors, typography, spacing, radii, elevation, and component specs are defined in `DESIGN.md` at the repo root (outside this docs site) - it must be followed for every UI change (new components, layouts, styling edits) rather than inventing ad hoc values. It defines token references like `{colors.primary}`, `{typography.body-md}`, `{rounded.md}`, `{spacing.lg}`.

## UI states - every fetch needs all four

Every tRPC query/mutation and every component displaying fetched or user-generated content must implement:

1. **Content** - the normal populated state.
2. **Loading** - `Skeleton` (`@/components/ui/skeleton`) for structured content with a known layout (lists, cards, tables); `Spinner` (`@/components/ui/spinner`) for short/unstructured loads (buttons mid-submit, small inline widgets); `Progress bar` for long-running, determinate operations (uploads, multi-step background jobs) where percentage/step feedback is meaningful.
3. **Empty** - the request succeeded but returned nothing. Use `Empty`/`EmptyHeader`/`EmptyTitle`/`EmptyDescription`/`EmptyContent` from `@/components/ui/empty`, always with a call to action - never blank space or a bare "No data" string. See `/demo/inngest`'s run-history panel for a working example.
4. **Error** - the request failed. Explain what went wrong and give the user something actionable - a "Try again" button wired to `refetch()` when retrying makes sense, otherwise a concrete next step.

With TanStack Query hooks (`useQuery`/`useSuspenseQuery` via `useTRPC()`):

| Query state | UI state |
|---|---|
| `isPending` / `isLoading` | Loading |
| `isError` | Error (wire `refetch` as the retry action) |
| `data` is empty array/null | Empty |
| otherwise | Content |

## Confirm dialogs

Deleting anything must always be confirmed through a dialog - never wire a delete straight to a click.

**`ConfirmDialog`** (`@/components/confirm-dialog`) - the standard "Are you sure?" dialog for ordinary, low-stakes deletes:

```tsx
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";

const [confirmOpen, setConfirmOpen] = useState(false);
const { mutate: deletePost, isPending } = useDeletePost();

<ConfirmDialog
  open={confirmOpen}
  onOpenChange={setConfirmOpen}
  title="Delete post?"
  description="This can't be undone."
  variant="destructive"
  isLoading={isPending}
  onConfirm={() =>
    deletePost({ id: post.id }, { onSuccess: () => setConfirmOpen(false) })
  }
/>;
```

**`CriticalConfirmDialog`** (`@/components/critical-confirm-dialog`) - for destructive, hard-to-reverse actions (deleting an account, an organization, a production resource). The confirm button stays disabled until the user retypes `confirmationValue` exactly:

```tsx
<CriticalConfirmDialog
  open={confirmOpen}
  onOpenChange={setConfirmOpen}
  title="Delete organization?"
  description="All projects, members, and data will be permanently deleted."
  confirmationValue={organization.name}
  isLoading={isPending}
  onConfirm={() =>
    deleteOrg({ id: organization.id }, { onSuccess: () => setConfirmOpen(false) })
  }
/>
```

Both take `isLoading` (pass a mutation's `isPending`) and never auto-close - close them yourself, typically from the mutation's `onSuccess`. See `src/features/demo/posts/components/post-item.tsx` for a working example.

## List pages: entity components

`src/components/entity-components.tsx` holds the presentational building blocks for list pages: `PageHeader` (title + optional actions), `EntityContainer` (page layout with `header`, `search` and `pagination` slots), `EntitySearch`, `EntityPagination`, and the two state views `EmptyView` (always takes an `action`, per the empty-state rule), `NoResultsView` (search or filter without a hit) and `ErrorView` (retry button). Loading states stay feature-specific (a skeleton shaped like your content, see `CustomersTable`). Their texts live in the `entity` i18n namespace. `src/hooks/use-entity-search.ts` is the matching debounced search hook for URL-backed `search` params.

They are deliberately data-agnostic: you bring the query and the params hook. See the [Pagination demo](./demos/pagination.md) for the full wiring, including server-side prefetching.

## Markdown

`MarkdownContent` (`src/components/markdown-content.tsx`) renders Markdown with the design tokens. It lazy-loads the actual renderer (`markdown-renderer.tsx`, `react-markdown` + `remark-gfm` + `rehype-highlight`) via `next/dynamic`, so the parser stays out of the main bundle. Fenced code blocks get syntax highlighting (token colors in `globals.css`), a language label and a copy button (`CopyButton`). Use it for LLM output; raw HTML in the source is escaped, so untrusted model output is safe. The AI chat demo uses it for assistant messages and asks the model to answer in Markdown through `AI_SYSTEM_PROMPT`.

## State management

- **Zustand** - client-only UI state that doesn't need to survive a refresh or sync with the server. there is no global store at the moment; features can have their own local store, like `demo/booking`'s wizard-step store.
- **TanStack Query** (via `useTRPC()`) - all server state. `src/trpc/client.tsx`'s `TRPCReactProvider` persists the query cache to IndexedDB with a 7-day retention, so data survives page reloads without a network round-trip. The cache holds user-specific data, so it is wiped on sign-out (`useSignOut()`), keyed by user id where the key is not a tRPC key, and invalidated across incompatible deployments by bumping `PERSIST_BUSTER`.
- **nuqs** - URL search params as state, for anything that should be shareable/bookmarkable (filters, pagination, sort). See `demo/pagination/params.ts` (also parsed on the server for prefetching).

## React Compiler

`reactCompiler: true` in `next.config.ts` turns on the React Compiler (requires the dev dependency `babel-plugin-react-compiler`). At build time it memoizes values, callbacks and JSX inside components and hooks, so do not write `useMemo` or `useCallback` for render performance. A Zod schema built from translated messages inside a form component, for example, is simply declared inline. 

If the compiler ever miscompiles a component, add the `"use no memo"` directive to that component or hook as an opt-out. Keep components pure (no mutation of props, state or refs during render), otherwise the compiler skips them.

## Internationalization (next-intl)

- The supported locales are defined once, in `SUPPORTED_LOCALES` (`src/config/model/locale.ts`), together with the `isSupportedLocale()` guard; `DEFAULT_LOCALE` is set in `src/config/constants.ts`. The server config, the cookie action and the language switcher all use it.
- Format dates, times and numbers with `useFormatter()` (client) or `getFormatter()` (server) from next-intl, never with `toLocaleDateString()`, `Intl.*("en-US")` or other hardcoded locales: they follow the active locale and avoid server/client mismatches. Keep timestamps as `Date` in state and format them at render time.
- Settings and list views show load errors with the shared `ErrorView` (`src/components/entity-components.tsx`), not with hand-built cards.

Supported locales: `en`, `de`. The active locale is stored in the `ui-locale` cookie, set/cleared by server actions in `src/app/actions/set-locale.ts`, and read by `src/i18n/request.ts` (falls back to `en`).

The locale is also stored on the user (`user.locale`, an additional Better Auth field). `LanguageToggle` writes both, `user.locale` first and the cookie second (the reverse order makes `LocaleSync` briefly revert the cookie and the UI flickers between languages). `LocaleSync` (mounted in the dashboard layout) reconciles them: on a new device or after clearing cookies the saved locale is applied to the cookie, and a user without a saved locale gets the active one stored. Logged-out pages only use the cookie.

Translation files: `messages/en.json`, `messages/de.json` - both share the same top-level namespace keys (`common`, `sidebar`, `auth`, `dashboard`, `posts`, `settings`, `pagination`, `booking`, `demo`, `entity`, `globalError`). Add new keys to both files. `globalError` is special: `src/app/global-error.tsx` renders without the i18n provider, so it imports these two files directly and picks one by browser language.

Server component:

```typescript
import { getTranslations } from "next-intl/server";
const t = await getTranslations("myFeature");
```

Client component:

```typescript
import { useTranslations } from "next-intl";
const t = useTranslations("myFeature");
```
