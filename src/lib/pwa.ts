/**
 * Removes a service worker left over from a production build on the same
 * origin, with its caches. In development it would answer from its cache:
 * dev chunks keep their file name when their code changes, which leads to
 * hydration errors and "Failed to find Server Action". Returns whether there
 * was one. Used by `PwaRegister`.
 */
export async function removeServiceWorker() {
  const registrations = await navigator.serviceWorker.getRegistrations()
  await Promise.all(registrations.map((item) => item.unregister()))
  if (typeof caches !== "undefined") {
    const names = await caches.keys()
    await Promise.all(
      names
        // The cache names of `public/sw.js`
        .filter((name) => /^(static|pages)-v\d+$/.test(name))
        .map((name) => caches.delete(name)),
    )
  }
  return registrations.length > 0
}

/**
 * Asks the service worker to drop its cached pages. Call this on sign-out:
 * the cached HTML is user-specific and must not be readable offline by the
 * next person on a shared device. No-op when no service worker is active.
 */
export function clearPwaPageCache() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return
  }
  navigator.serviceWorker.controller?.postMessage("clear-pages-cache")
}
