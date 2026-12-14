import type React from "react"
import { useEffect } from "react"

/** A smaller loss of height is a collapsing browser bar, not a keyboard. */
const MIN_KEYBOARD_HEIGHT = 150
/** Frames without a change before the keyboard counts as settled. */
const STABLE_FRAMES = 8
/** Upper bound for one tracking run, in case the viewport never settles. */
const MAX_TRACK_MS = 1500

/** Whether a swipe starting at `target` has something to scroll inside `root`. */
function canScroll(target: EventTarget | null, root: HTMLElement) {
  let el = target instanceof Element ? target : null
  while (el && el !== root) {
    const { overflowX, overflowY } = getComputedStyle(el)
    const scrollsY =
      el.scrollHeight > el.clientHeight && /auto|scroll/.test(overflowY)
    const scrollsX =
      el.scrollWidth > el.clientWidth && /auto|scroll/.test(overflowX)
    if (scrollsY || scrollsX) return true
    el = el.parentElement
  }
  return false
}

/**
 * Used by the AI chat demo, on the element inside the page.
 *
 * Keeps the chat like a native app while the on-screen keyboard is open: the
 * headers stay where they are, only the composer moves up and the messages get
 * shorter.
 *
 * Android Chrome resizes the page itself (`interactiveWidget: "resizes-content"`
 * in the root layout), so there is nothing to do there. iOS Safari ignores
 * that: it keeps the layout viewport, shrinks only the visual viewport and pans
 * it to reveal the field. So the page area follows the visual viewport: its
 * height and a translation by the pan.
 *
 * The visual viewport reports late and in steps while the keyboard slides, so
 * it is read every frame from the focus change until it settles, and written
 * with a transform (no layout of the position, no scrolling of the window).
 * Scrolling the window back fought the browser's own pan and made everything
 * jump up and down.
 */
export function useFitAboveKeyboard(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport
    const page = ref.current?.closest<HTMLElement>(
      '[data-slot="sidebar-inset"]',
    )
    if (!viewport || !page) return

    let fitted = false
    let frame = 0
    let last = ""

    const reset = () => {
      fitted = false
      last = ""
      page.style.height = ""
      page.style.transform = ""
    }

    const apply = () => {
      const covered = window.innerHeight - viewport.height
      // Pinch zoom shrinks the visual viewport too. Fields in dialogs are not
      // part of the page, the browser has to reveal them itself.
      const keyboardOpen =
        Math.abs(viewport.scale - 1) < 0.01 &&
        covered > MIN_KEYBOARD_HEIGHT &&
        page.contains(document.activeElement)

      if (!keyboardOpen) {
        if (fitted) reset()
        return "closed"
      }

      const height = Math.round(viewport.height)
      const top = Math.round(viewport.offsetTop + window.scrollY)
      const key = `${height}:${top}`
      if (key !== last) {
        last = key
        fitted = true
        page.style.height = `${height}px`
        page.style.transform = top ? `translateY(${top}px)` : ""
      }
      return key
    }

    /** Follows the viewport every frame until it stops changing. */
    const track = () => {
      cancelAnimationFrame(frame)
      const until = performance.now() + MAX_TRACK_MS
      let previous = ""
      let stable = 0
      const step = () => {
        const state = apply()
        stable = state === previous ? stable + 1 : 0
        previous = state
        if (stable < STABLE_FRAMES && performance.now() < until) {
          frame = requestAnimationFrame(step)
        }
      }
      step()
    }

    // Swiping a part that cannot scroll would pan the page behind the keyboard
    const onTouchMove = (event: TouchEvent) => {
      if (!fitted || event.touches.length > 1) return
      if (!canScroll(event.target, page)) event.preventDefault()
    }

    track()
    document.addEventListener("focusin", track)
    document.addEventListener("focusout", track)
    viewport.addEventListener("resize", track)
    viewport.addEventListener("scroll", track)
    page.addEventListener("touchmove", onTouchMove, { passive: false })

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener("focusin", track)
      document.removeEventListener("focusout", track)
      viewport.removeEventListener("resize", track)
      viewport.removeEventListener("scroll", track)
      page.removeEventListener("touchmove", onTouchMove)
      reset()
    }
  }, [ref])
}
