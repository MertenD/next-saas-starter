/** Sign-up stopped because Polar says the address cannot receive email. */
export const EMAIL_UNDELIVERABLE = "EMAIL_UNDELIVERABLE"

/**
 * Better Auth's codes (and ours) the auth forms explain in their own words,
 * see `common.errors.auth` in the messages. Others get the generic text.
 */
export const EXPLAINED_AUTH_ERRORS = [
  "USER_ALREADY_EXISTS",
  "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
  "INVALID_EMAIL",
  "INVALID_EMAIL_OR_PASSWORD",
  "INVALID_PASSWORD",
  "PASSWORD_TOO_SHORT",
  "PASSWORD_TOO_LONG",
  "EMAIL_NOT_VERIFIED",
  "INVALID_TOKEN",
  "TOKEN_EXPIRED",
  EMAIL_UNDELIVERABLE,
] as const

export type ExplainedAuthError = (typeof EXPLAINED_AUTH_ERRORS)[number]

export function isExplainedAuthError(
  code: string | undefined,
): code is ExplainedAuthError {
  return (EXPLAINED_AUTH_ERRORS as readonly string[]).includes(code ?? "")
}

/** Errors about the address itself, shown at the email field. */
const EMAIL_ERRORS: readonly string[] = [
  "USER_ALREADY_EXISTS",
  "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
  "INVALID_EMAIL",
  EMAIL_UNDELIVERABLE,
]

export function isEmailError(code: string | undefined) {
  return EMAIL_ERRORS.includes(code ?? "")
}

/**
 * Whether Polar refused to create a customer because of the email address
 * (a 422 `HTTPValidationError` whose detail points at an `email` field, for
 * example "The domain name example.com does not accept email"). Checked by
 * shape, so it needs no SDK import.
 */
export function isPolarEmailRejection(error: unknown) {
  if (typeof error !== "object" || error === null) return false
  const { detail } = error as { detail?: unknown }
  if (!Array.isArray(detail)) return false
  return detail.some(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      Array.isArray((item as { loc?: unknown }).loc) &&
      (item as { loc: unknown[] }).loc.includes("email"),
  )
}
