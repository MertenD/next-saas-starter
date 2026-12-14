/** Error code of a deletion that stopped because Polar failed. */
export const BILLING_DELETION_FAILED = "BILLING_DELETION_FAILED"

/** Where the link in the confirmation email leads. */
export const DELETE_ACCOUNT_PATH = "/delete-account"

export type DeletionFailure = "billing" | "invalidLink" | "signedOut" | "failed"

/** Why Better Auth did not delete the account, as far as the user can act on it. */
export function getDeletionFailure(error: {
  code?: string
  status?: number
}): DeletionFailure {
  if (error.code === BILLING_DELETION_FAILED) return "billing"
  if (error.code === "INVALID_TOKEN") return "invalidLink"
  if (error.status === 401) return "signedOut"
  return "failed"
}
