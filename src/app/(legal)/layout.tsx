import type React from "react"
import { PublicShell } from "@/components/public-shell"

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PublicShell>{children}</PublicShell>
}
