"use client"

import * as React from "react"
import { SlidersHorizontal, X } from "lucide-react"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/v2/primitives/sheet"
import { Button } from "@/components/v2/primitives/button"
import { Input } from "@/components/v2/primitives/input"
import { Label } from "@/components/v2/primitives/label"
import { DateRangePicker } from "@/components/v2/primitives/date-picker"
import { cn } from "@/components/v2/primitives/utils"
import {
  EMPTY_TOOLBAR,
  type TransactionsToolbarValue,
} from "@/components/v2/transactions/transactions-toolbar"
import { EventCombobox } from "@/components/v2/transactions/category-combobox"
import { RangeChips } from "@/components/v2/transactions/range-chips"
import { useEvents } from "@/hooks/use-events"

type MobileFiltersSheetProps = {
  value: TransactionsToolbarValue
  onChange: (next: TransactionsToolbarValue) => void
  /** Visible only on mobile — desktop uses the inline toolbar. */
  className?: string
}

export function MobileFiltersSheet({
  value,
  onChange,
  className,
}: MobileFiltersSheetProps) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  const { events } = useEvents()

  React.useEffect(() => {
    if (open) setDraft(value)
  }, [open, value])

  const activeCount = [
    value.search,
    value.event,
    value.start || value.end || (value.activeRange && value.activeRange !== "ALL"),
  ].filter(Boolean).length

  const apply = () => {
    onChange(draft)
    setOpen(false)
  }

  const clear = () => {
    setDraft(EMPTY_TOOLBAR)
    onChange(EMPTY_TOOLBAR)
    setOpen(false)
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={activeCount > 0 ? `Filtros, ${activeCount} em uso` : "Filtros"}
        className={cn("relative shrink-0 max-md:size-11 md:hidden", className)}
      >
        <SlidersHorizontal />
        {activeCount > 0 && (
          <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold tabular-nums text-primary-foreground">
            {activeCount}
          </span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="flex max-h-[calc(var(--vvh)-var(--safe-t)-0.5rem)] flex-col gap-0 rounded-t-2xl border-t border-border p-0"
        >
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription>
              Refina a tabela e as métricas do período.
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
            <div className="space-y-1.5">
              <Label htmlFor="mfilter-search">Buscar</Label>
              <Input
                id="mfilter-search"
                placeholder="Descrição, categoria, evento, pagador…"
                value={draft.search}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, search: e.target.value }))
                }
              />
            </div>
            {(events.length > 0 || draft.event) && (
              <div className="space-y-1.5">
                <Label htmlFor="mfilter-event">Evento</Label>
                <EventCombobox
                  id="mfilter-event"
                  value={draft.event}
                  onChange={(event) => setDraft((d) => ({ ...d, event }))}
                  events={events}
                  allowCreate={false}
                  placeholder="Todos os eventos"
                  labels={{ search: "Buscar evento…", none: "Todos os eventos" }}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>Período rápido</Label>
              <RangeChips value={draft} onChange={setDraft} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mfilter-range">Período personalizado</Label>
              <DateRangePicker
                id="mfilter-range"
                start={draft.start}
                end={draft.end}
                onChange={(next) =>
                  setDraft((d) => ({
                    ...d,
                    start: next.start,
                    end: next.end,
                    activeRange: null,
                  }))
                }
                align="start"
                numberOfMonths={1}
                className="w-full"
              />
            </div>
          </div>
          <SheetFooter>
            <Button variant="ghost" onClick={clear}>
              <X className="size-4" />
              Limpar
            </Button>
            <Button onClick={apply}>Aplicar</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
