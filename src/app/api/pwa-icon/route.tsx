import { ImageResponse } from "next/og"
import type { NextRequest } from "next/server"
import { appIconSvg, svgDataUrl } from "@/config/brand"

/** PNG app icons for the manifest, `?maskable=1` without rounded corners. */
export function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const requested = Number.parseInt(searchParams.get("size") ?? "192", 10)
  const size = Math.min(
    Math.max(Number.isNaN(requested) ? 192 : requested, 48),
    512,
  )
  const rounded = searchParams.get("maskable") !== "1"

  return new ImageResponse(
    // biome-ignore lint/performance/noImgElement: rendered to a PNG, not a page
    <img
      alt=""
      src={svgDataUrl(appIconSvg({ rounded }))}
      width={size}
      height={size}
    />,
    { width: size, height: size },
  )
}
