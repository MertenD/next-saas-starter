import { THEME_COLOR } from "@/config/constants"

/**
 * The placeholder app mark, one source for the manifest icons and the Apple
 * touch icon. `src/app/icon.svg` is a copy of it (`brand.test.ts` keeps them in
 * sync). Replace the shape with your own logo. It uses no text, the image
 * renderer has no fonts for text inside an SVG.
 */
const MARK =
  '<circle cx="16" cy="16" r="8" fill="none" stroke="#fff" stroke-width="4"/><circle cx="16" cy="16" r="2.5" fill="#fff"/>'

/** `rounded: false` for icons the device crops itself (iOS, Android maskable). */
export function appIconSvg({ rounded = true }: { rounded?: boolean } = {}) {
  const radius = rounded ? 7 : 0
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="${THEME_COLOR}"/>${MARK}</svg>\n`
}

export function svgDataUrl(svg: string) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
