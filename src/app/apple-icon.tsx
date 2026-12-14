import { ImageResponse } from "next/og"
import { appIconSvg, svgDataUrl } from "@/config/brand"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

/** Home screen icon on iOS, which rounds the corners itself. */
export default function AppleIcon() {
  return new ImageResponse(
    // biome-ignore lint/performance/noImgElement: rendered to a PNG, not a page
    <img
      alt=""
      src={svgDataUrl(appIconSvg({ rounded: false }))}
      width={size.width}
      height={size.height}
    />,
    size,
  )
}
