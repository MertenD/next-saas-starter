"use client"

import {
  AlertTriangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PackageOpenIcon,
  SearchIcon,
  SearchXIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import type React from "react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { getPageItems } from "@/lib/pagination"

/*
 * Reusable building blocks for list/"entity" pages (header + search +
 * content + pagination + empty/error states). They are presentational and
 * data-agnostic - wire them to your own params hook and query. The reference
 * usage is the pagination demo (`src/features/demo/pagination`, route
 * `/demo/pagination`).
 */

type PageHeaderProps = {
  title: React.ReactNode
  description?: React.ReactNode
  /** Buttons on the right, they wrap below the title when space is tight. */
  actions?: React.ReactNode
}

/** The heading of a dashboard page: same size, weight and spacing everywhere. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="break-words font-bold text-2xl">{title}</h1>
        {description && (
          <div className="mt-1 text-body-sm text-muted-foreground">
            {description}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  )
}

type EntityContainerProps = {
  children: React.ReactNode
  header?: React.ReactNode
  search?: React.ReactNode
  pagination?: React.ReactNode
}

/** Page-level layout: header on top, search above the content, pagination below. */
export function EntityContainer({
  children,
  header,
  search,
  pagination,
}: EntityContainerProps) {
  return (
    <div className="flex flex-col gap-6 p-6">
      {header}
      <div className="flex flex-col gap-y-4">
        {search}
        {children}
      </div>
      {pagination}
    </div>
  )
}

type EntitySearchProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/** Controlled search input. Combine with `useEntitySearch` for debounced URL-backed search. */
export function EntitySearch({
  value,
  onChange,
  placeholder,
}: EntitySearchProps) {
  const t = useTranslations("entity")

  return (
    <div className="relative w-full sm:max-w-xs">
      <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
      <Input
        className="pl-9"
        placeholder={placeholder ?? t("searchPlaceholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

type EntityPaginationProps = {
  page: number
  totalPages: number
  totalCount?: number
  onPageChange: (newPage: number) => void
  disabled?: boolean
}

/**
 * Result count, page numbers with previous and next. The buttons are hidden
 * when there is only one page.
 */
export function EntityPagination({
  page,
  totalPages,
  totalCount,
  onPageChange,
  disabled,
}: EntityPaginationProps) {
  const t = useTranslations("entity")
  const pages = Math.max(1, totalPages)

  return (
    <nav
      aria-label={t("pagination")}
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-body-sm text-muted-foreground">
        {totalCount !== undefined && t("resultsCount", { count: totalCount })}
      </p>
      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("previous")}
            disabled={page <= 1 || disabled}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeftIcon />
          </Button>
          {/* On phones the label replaces the numbers */}
          <span className="px-2 text-body-sm text-muted-foreground sm:hidden">
            {t("pageOf", { page, totalPages: pages })}
          </span>
          {getPageItems(page, pages).map((item) =>
            typeof item === "number" ? (
              <Button
                key={item}
                variant={item === page ? "default" : "ghost"}
                size="icon-sm"
                className="hidden sm:inline-flex"
                aria-label={t("goToPage", { page: item })}
                aria-current={item === page ? "page" : undefined}
                disabled={disabled}
                onClick={() => onPageChange(item)}
              >
                {item}
              </Button>
            ) : (
              <span
                key={item}
                aria-hidden
                className="hidden px-1 text-muted-foreground sm:inline"
              >
                ...
              </span>
            ),
          )}
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("next")}
            disabled={page >= pages || disabled}
            onClick={() => onPageChange(Math.min(pages, page + 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </nav>
  )
}

/** A search or filter without a hit, which is not the same as "nothing yet". */
export function NoResultsView({
  query,
  onReset,
}: {
  query?: string
  onReset: () => void
}) {
  const t = useTranslations("entity")

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>{t("noResultsTitle")}</EmptyTitle>
        <EmptyDescription className="break-words">
          {query
            ? t("noResultsDescription", { query })
            : t("noResultsFiltered")}
        </EmptyDescription>
      </EmptyHeader>
      <Button variant="outline" onClick={onReset}>
        {t("resetSearch")}
      </Button>
    </Empty>
  )
}

type ErrorViewProps = {
  message?: string
  onRetry?: () => void
}

/** Error state: plain-language message plus a retry action. */
export function ErrorView({ message, onRetry }: ErrorViewProps) {
  const t = useTranslations("entity")

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangleIcon />
        </EmptyMedia>
        <EmptyTitle>{t("errorTitle")}</EmptyTitle>
        <EmptyDescription>{message ?? t("errorDescription")}</EmptyDescription>
      </EmptyHeader>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
    </Empty>
  )
}

type EmptyViewProps = {
  title?: string
  message?: string
  /** Call to action (e.g. "Clear filters" or "Create item"). Always provide one. */
  action?: { label: string; onClick: () => void }
}

/** Empty state: nothing to show. Pass an `action` so the user always has a next step. */
export function EmptyView({ title, message, action }: EmptyViewProps) {
  const t = useTranslations("entity")

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <PackageOpenIcon />
        </EmptyMedia>
        <EmptyTitle>{title ?? t("emptyTitle")}</EmptyTitle>
        {message && <EmptyDescription>{message}</EmptyDescription>}
      </EmptyHeader>
      {action && (
        <Button variant="outline" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </Empty>
  )
}
