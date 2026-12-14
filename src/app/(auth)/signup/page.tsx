import RegisterForm from "@/features/auth/register-form"
import { requireUnauth } from "@/lib/auth-utils"
import { getEnabledOAuthProviders } from "@/lib/oauth-providers"
import { authTitle } from "@/lib/page-metadata"

/** `?plan=pro` comes from "Start with Pro" and leads on to the payment. */
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string | string[] }>
}) {
  await requireUnauth()
  const { plan } = await searchParams

  return (
    <RegisterForm
      oauthProviders={getEnabledOAuthProviders()}
      startWithPro={plan === "pro"}
    />
  )
}

export const generateMetadata = () => authTitle("register")
