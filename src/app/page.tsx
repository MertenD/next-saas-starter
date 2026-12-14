import { redirect } from "next/navigation"
import { LandingPage } from "@/features/landing/components/landing-page"
import { getSessionOnServer } from "@/lib/auth-utils"

/** The public start page. Signed-in users go on to the app. */
export default async function HomePage() {
  if (await getSessionOnServer()) redirect("/dashboard")
  return <LandingPage />
}
