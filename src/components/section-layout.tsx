"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import Link from "next/link"
import type React from "react"
import { useRef } from "react"
import { cn } from "@/lib/utils"

export type Section<Id extends string> = {
  id: Id
  label: string
  /** One line saying what the section holds. */
  description: string
  icon: React.ElementType
  content: React.ReactNode
}

type SectionLayoutProps<Id extends string> = {
  /** The page title (rendered as the `h1`). */
  title: string
  /** At least one. The first is shown next to the navigation when none is selected. */
  sections: [Section<Id>, ...Section<Id>[]]
  /** The selected section, `null` when none is (the list on narrow screens). */
  activeId: Id | null
  /** The URL of a section, or of the overview for `null`. */
  getHref: (id: Id | null) => string
  /** Switches the section on the client, instead of following the link. */
  onSelect: (id: Id | null) => void
}

/**
 * A page with sub-sections, like the settings. It adapts to the space it has
 * (a container query, so the width of the app sidebar counts too):
 *
 * - Wide: a sticky navigation on the left, the selected section on the right
 *   (the first one if nothing is selected).
 * - Narrow: first a list of all sections with their descriptions, then the
 *   selected section alone with a link back to the list.
 *
 * Which view is visible is decided by CSS only, so server and client render the
 * same markup. The entries are real links (open in a new tab works), a normal
 * click is handled by `onSelect`. Used by `SettingsSections`.
 */
export function SectionLayout<Id extends string>({
  title,
  sections,
  activeId,
  getHref,
  onSelect,
}: SectionLayoutProps<Id>) {
  const rootRef = useRef<HTMLDivElement>(null)
  const shown =
    sections.find((section) => section.id === activeId) ?? sections[0]
  const isSelected = activeId !== null

  function select(id: Id | null) {
    onSelect(id)
    // After scrolling down, a newly opened section must start at its top again
    const root = rootRef.current
    if (root && root.getBoundingClientRect().top < 0) root.scrollIntoView()
  }

  return (
    <div ref={rootRef} className="@container/sections w-full max-w-5xl">
      <div className="flex flex-col gap-6">
        <h1
          className={cn(
            "font-bold text-2xl",
            isSelected && "sr-only @2xl/sections:not-sr-only",
          )}
        >
          {title}
        </h1>

        <div className="@2xl/sections:grid @2xl/sections:grid-cols-[13rem_minmax(0,1fr)] @2xl/sections:items-start @2xl/sections:gap-8">
          <nav
            aria-label={title}
            className={cn(
              "@2xl/sections:sticky @2xl/sections:top-6 @2xl/sections:block",
              isSelected && "hidden",
            )}
          >
            <ul className="@2xl/sections:flex @2xl/sections:flex-col @2xl/sections:gap-1 divide-y @2xl/sections:divide-y-0 overflow-hidden rounded-md @2xl/sections:rounded-none border @2xl/sections:border-0">
              {sections.map(({ id, label, description, icon: Icon }) => (
                <li key={id}>
                  <Link
                    href={getHref(id)}
                    prefetch={false}
                    onNavigate={(event) => {
                      event.preventDefault()
                      select(id)
                    }}
                    aria-current={id === shown.id ? "true" : undefined}
                    className={cn(
                      "flex items-center gap-4 @2xl/sections:gap-3 @2xl/sections:rounded-sm @2xl/sections:px-3 @2xl/sections:py-2.5 p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
                      id === shown.id
                        ? "@2xl/sections:bg-secondary @2xl/sections:text-foreground"
                        : "@2xl/sections:text-muted-foreground @2xl/sections:hover:text-foreground",
                    )}
                  >
                    <span className="flex @2xl/sections:size-5 size-10 shrink-0 items-center justify-center rounded-full @2xl/sections:bg-transparent bg-secondary">
                      <Icon
                        aria-hidden
                        className="size-5 @2xl/sections:size-4"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block @2xl/sections:text-button-sm text-title-sm">
                        {label}
                      </span>
                      <span className="@2xl/sections:hidden block text-body-sm text-muted-foreground">
                        {description}
                      </span>
                    </span>
                    <ChevronRightIcon
                      aria-hidden
                      className="@2xl/sections:hidden size-5 shrink-0 text-muted-foreground"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section
            aria-labelledby="section-heading"
            className={cn(
              "@2xl/sections:flex min-w-0 max-w-2xl flex-col gap-6",
              isSelected ? "flex" : "hidden",
            )}
          >
            <div className="flex flex-col gap-1">
              <Link
                href={getHref(null)}
                prefetch={false}
                onNavigate={(event) => {
                  event.preventDefault()
                  select(null)
                }}
                className="-ml-1 @2xl/sections:hidden inline-flex h-10 w-fit items-center gap-1 rounded-sm pr-2 text-button-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <ChevronLeftIcon aria-hidden className="size-5" />
                {title}
              </Link>
              <h2 id="section-heading" className="text-display-sm">
                {shown.label}
              </h2>
              <p className="text-body-sm text-muted-foreground">
                {shown.description}
              </p>
            </div>
            {/* The key gives every section its own component state */}
            <div key={shown.id}>{shown.content}</div>
          </section>
        </div>
      </div>
    </div>
  )
}
