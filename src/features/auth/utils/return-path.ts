import { DELETE_ACCOUNT_PATH } from "@/features/privacy/model/account-deletion"
import { UPGRADE_PATH } from "@/features/subscriptions/model/pro-start"

/** The pages sign-in may lead back to, through `/login?next=`. */
const RETURN_PATHS: readonly string[] = [DELETE_ACCOUNT_PATH, UPGRADE_PATH]

/** Only serves to parse relative paths, nothing is ever sent there. */
const PARSE_ORIGIN = "http://app.invalid"

/**
 * The `next` parameter of the login page, if it may be followed. Anyone can
 * write such a link, so only listed pages of this app pass: everything else
 * (other sites included) is dropped and sign-in leads into the app as usual.
 */
export function getReturnPath(next: unknown): string | undefined {
  if (typeof next !== "string" || !next.startsWith("/")) return undefined
  const url = new URL(next, PARSE_ORIGIN)
  if (url.origin !== PARSE_ORIGIN || !RETURN_PATHS.includes(url.pathname)) {
    return undefined
  }
  return url.pathname + url.search
}

export function loginUrlReturningTo(path: string) {
  return `/login?${new URLSearchParams({ next: path })}`
}
