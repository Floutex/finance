"use client"

import * as React from "react"
import { ArrowLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/v2/primitives/button"
import { Currency } from "@/components/v2/finance/currency"
import { cn } from "@/components/v2/primitives/utils"
import { buildCategorySlices, rowMeta, type CategoryTotal } from "@/lib/v2/category-slices"

const MAX_SLICES = 8
const COLLAPSED_ROWS = 5

export type CategoryView = {
  id: string
  label: string
  data: CategoryTotal[]
  drilldownFor: (category: string) => CategoryTotal[]
}

/**
 * Versão de celular dos donuts por categoria: um cartão só, alternando entre as
 * visões, com barras na linha em vez de rosca + legenda.
 */
export function CategoryBars({ views }: { views: CategoryView[] }) {
  const [viewId, setViewId] = React.useState(views[0].id)
  const [selected, setSelected] = React.useState<string | null>(null)
  const [expanded, setExpanded] = React.useState(false)
  const view = views.find((v) => v.id === viewId) ?? views[0]

  // Filtro mudou e a categoria aberta sumiu: volta para a lista.
  const open =
    selected && view.data.some((d) => d.category === selected) ? selected : null

  const { slices, total } = buildCategorySlices(
    open ? view.drilldownFor(open) : view.data,
    MAX_SLICES
  )
  const max = Math.max(...slices.map((s) => s.total), 0)
  const visible = open || expanded ? slices : slices.slice(0, COLLAPSED_ROWS)

  return (
    <section className="surface-1 rounded-lg p-3">
      <header className="flex min-h-10 items-center justify-between gap-2">
        {open ? (
          <>
            <Button variant="ghost" size="sm" className="-ml-2" onClick={() => setSelected(null)}>
              <ArrowLeft />
              Voltar
            </Button>
            <h2 className="truncate text-sm font-medium">{open}</h2>
          </>
        ) : (
          <>
            <h2 className="text-sm font-medium">Por categoria</h2>
            <div className="flex rounded-md bg-muted p-0.5">
              {views.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={v.id === view.id}
                  onClick={() => setViewId(v.id)}
                  className={cn(
                    "h-9 rounded px-3 text-xs font-medium text-muted-foreground",
                    v.id === view.id && "bg-background text-foreground"
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </>
        )}
      </header>

      {slices.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Sem dados no período</p>
      ) : (
        <ul className="mt-1">
          {visible.map((s, i) => {
            const canOpen = !open && s.category !== "Outros"
            const meta = rowMeta(s)
            return (
              <li key={`${s.category}-${i}`}>
                <button
                  type="button"
                  disabled={!canOpen}
                  onClick={() => setSelected(s.category)}
                  className="flex w-full items-center gap-2 py-2 text-left"
                >
                  <span className="min-w-0 flex-1 space-y-1.5">
                    <span className="flex items-baseline gap-2 text-[13px]">
                      <span className="min-w-0 flex-1 truncate">
                        {s.category}
                        {meta && (
                          <span className="ml-1.5 text-[11px] text-muted-foreground">{meta}</span>
                        )}
                      </span>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {total > 0 ? Math.round((s.total / total) * 100) : 0}%
                      </span>
                      <Currency value={s.total} className="font-medium" />
                    </span>
                    <span className="block h-1 rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-foreground/70"
                        style={{ width: `${max > 0 ? (s.total / max) * 100 : 0}%` }}
                      />
                    </span>
                  </span>
                  {!open && (
                    <ChevronRight
                      className={cn("size-4 text-muted-foreground", !canOpen && "invisible")}
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {!open && slices.length > COLLAPSED_ROWS && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-muted-foreground"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "Mostrar menos" : `Mostrar mais ${slices.length - COLLAPSED_ROWS}`}
        </Button>
      )}
    </section>
  )
}
