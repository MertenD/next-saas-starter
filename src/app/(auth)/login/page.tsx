import LoginForm from "@/features/auth/login-form"
import { getReturnPath } from "@/features/auth/utils/return-path"
import { requireUnauth } from "@/lib/auth-utils"
import { getEnabledOAuthProviders } from "@/lib/oauth-providers"
import { authTitle } from "@/lib/page-metadata"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  await requireUnauth()
  const { next } = await searchParams

  return (
    <LoginForm
      oauthProviders={getEnabledOAuthProviders()}
      returnPath={getReturnPath(next)}
    />
  )
}

export const generateMetadata = () => authTitle("login")
