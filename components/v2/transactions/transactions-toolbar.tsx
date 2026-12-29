"use client"

import * as React from "react"
import { Search, X } from "lucide-react"

import { cn } from "@/components/v2/primitives/utils"
import { Button } from "@/components/v2/primitives/button"
import { Input } from "@/components/v2/primitives/input"
import { DateRangePicker } from "@/components/v2/primitives/date-picker"
import { EventCombobox } from "@/components/v2/transactions/category-combobox"
import { useEvents } from "@/hooks/use-events"

export const RANGES = ["1M", "3M", "6M", "1A", "ALL"] as const
type Range = (typeof RANGES)[number]

export type TransactionsToolbarValue = {
  search: string
  event: string
  start: string
  end: string
  activeRange: Range | null
}

export const EMPTY_TOOLBAR: TransactionsToolbarValue = {
  search: "",
  event: "",
  start: "",
  end: "",
  activeRange: null,
}

type TransactionsToolbarProps = {
  value: TransactionsToolbarValue
  onChange: (next: TransactionsToolbarValue) => void
  /** Disables quick-range chips if not enough data exists yet. */
  disabledQuickRange?: boolean
  /** Quick-range chip labels (defaults to RANGES). */
  className?: string
}

export const RANGE_LABELS: Record<Range, string> = {
  "1M": "1m",
  "3M": "3m",
  "6M": "6m",
  "1A": "1a",
  ALL: "Tudo",
}

export function TransactionsToolbar({
  value,
  onChange,
  disabledQuickRange,
  className,
}: TransactionsToolbarProps) {
  const { events } = useEvents()

  const setRange = (range: Range) => {
    onChange({ ...value, activeRange: range })
  }

  const setSearch = (search: string) => {
    onChange({ ...value, search })
  }

  const setRangeDates = (next: { start: string; end: string }) =>
    onChange({ ...value, start: next.start, end: next.end, activeRange: null })

  const clearAll = () => onChange(EMPTY_TOOLBAR)

  const hasFilter =
    value.search || value.event || value.start || value.end || value.activeRange

  return (
    <div className={cn("hidden flex-wrap items-center gap-2 md:flex", className)}>
      <div className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar descrição, categoria, evento, pagador…"
          value={value.search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 pl-8"
        />
      </div>

      {(events.length > 0 || value.event) && (
        <EventCombobox
          value={value.event}
          onChange={(event) => onChange({ ...value, event })}
          events={events}
          allowCreate={false}
          placeholder="Todos os eventos"
          labels={{ search: "Buscar evento…", none: "Todos os eventos" }}
          className="w-[200px]"
        />
      )}

      <div className="ml-auto flex items-center gap-2">
        <div className="flex h-9 items-center rounded-md border border-border bg-transparent p-0.5">
          {RANGES.map((r) => (
            <Button
              key={r}
              type="button"
              variant={value.activeRange === r ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setRange(r)}
              disabled={disabledQuickRange}
              className="h-7 px-2 text-[11px] font-medium uppercase"
            >
              {RANGE_LABELS[r]}
            </Button>
          ))}
        </div>

        <DateRangePicker
          start={value.start}
          end={value.end}
          onChange={setRangeDates}
          className="w-[230px]"
          aria-label="Período"
        />

        {hasFilter && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAll}
            className="text-muted-foreground"
          >
            <X className="size-3.5" />
            Limpar
          </Button>
        )}
      </div>
    </div>
  )
}
