/**
 * Access roles of the Better Auth admin plugin; new users get "user". "owner"
 * comes only from `OWNER_EMAILS` (see `syncOwnerRole` in `src/lib/auth.ts`),
 * "admin" is appointed in the admin UI. Owners and admins have the same
 * permissions; the difference is where the role is managed.
 */
export const USER_ROLES = ["user", "admin", "owner"] as const

/** One of {@link USER_ROLES}. */
export type UserRole = (typeof USER_ROLES)[number]

/** Roles an admin can hand out in the UI (the owner role is not assignable). */
export const ASSIGNABLE_ROLES = ["user", "admin"] as const

export const ADMIN_ROLE: UserRole = "admin"
export const OWNER_ROLE: UserRole = "owner"

/** Whether a role may open `/admin` and call `adminProcedure` endpoints: admin or owner. */
export function isAdminRole(role: string | null | undefined) {
  return role === ADMIN_ROLE || role === OWNER_ROLE
}

/** Whether a role is the env-managed owner role. */
export function isOwnerRole(role: string | null | undefined) {
  return role === OWNER_ROLE
}
