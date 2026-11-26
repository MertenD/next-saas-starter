import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/**
 * `false` on the server and while a component hydrates, `true` from then on
 * (and right away for components first rendered in the browser). Use it when
 * the browser may already know something the server did not when it rendered
 * the HTML, for example a client query that is read outside of the subtree that
 * prefetched it: rendering it during hydration would be a hydration mismatch.
 * Used by `useSubscription`.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
