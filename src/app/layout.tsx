import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter } from "next/font/google"
import "./globals.css"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { NextIntlClientProvider } from "next-intl"
import { getLocale, getMessages } from "next-intl/server"
import PlausibleProvider from "next-plausible"
import { ThemeProvider } from "next-themes"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import type React from "react"
import { PwaRegister } from "@/components/pwa-register"
import { ThemedToaster } from "@/components/themed-toaster"
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR } from "@/config/constants"
import { TRPCReactProvider } from "@/trpc/client"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
  // Android Chrome resizes the page for the keyboard instead of panning it.
  // iOS needs `useFitAboveKeyboard` on top.
  interactiveWidget: "resizes-content",
}

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: APP_DESCRIPTION,
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()])
  const plausibleSrc = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC

  const app = (
    <TRPCReactProvider>
      <NuqsAdapter>
        {children}
        <ThemedToaster />
        <PwaRegister />
        {process.env.NODE_ENV !== "production" && <ReactQueryDevtools />}
      </NuqsAdapter>
    </TRPCReactProvider>
  )

  return (
    // next-themes sets the class on <html> before React loads
    <html
      lang={locale}
      className={`${inter.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider locale={locale} messages={messages}>
            {plausibleSrc ? (
              <PlausibleProvider src={plausibleSrc}>{app}</PlausibleProvider>
            ) : (
              app
            )}
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
