import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * The type scale of `DESIGN.md` (`--text-*` in `src/app/globals.css`). Without
 * this list `tailwind-merge` takes `text-button-sm` for a text color and drops
 * a real one such as `text-primary-foreground` (or the other way round). Add
 * every new type token here.
 */
const FONT_SIZES = [
  "display-xl",
  "display-lg",
  "display-md",
  "display-sm",
  "title-md",
  "title-sm",
  "body-md",
  "body-sm",
  "caption",
  "caption-sm",
  "badge",
  "button-md",
  "button-sm",
]

const twMerge = extendTailwindMerge({
  extend: { theme: { text: FONT_SIZES } },
})

/**
 * Merges Tailwind class names safely, resolving conflicting utility classes
 * (e.g. `"p-2 p-4"` -> `"p-4"`) via `tailwind-merge` after combining
 * conditional class inputs with `clsx`. Use this instead of raw string
 * concatenation whenever classes are composed conditionally or overridden
 * via props (e.g. `className`).
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
