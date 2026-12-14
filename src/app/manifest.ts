import type { MetadataRoute } from "next"
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR } from "@/config/constants"

/**
 * Web app manifest, served at `/manifest.webmanifest` by Next.js. Together
 * with the service worker (`public/sw.js`, registered by
 * `src/components/pwa-register.tsx`) this makes the app installable.
 * The PNG icons are rendered by `src/app/api/pwa-icon/route.tsx` from the
 * mark in `src/config/brand.ts`.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_DESCRIPTION,
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: THEME_COLOR,
    orientation: "portrait",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/api/pwa-icon?size=192", sizes: "192x192", type: "image/png" },
      { src: "/api/pwa-icon?size=512", sizes: "512x512", type: "image/png" },
      {
        // Android crops it to its own shape, so it has no corners of its own
        src: "/api/pwa-icon?size=512&maskable=1",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
