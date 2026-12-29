import * as React from "react"

import { Currency } from "@/components/v2/finance/currency"

type MetricCardProps = {
  label: string
  hint: React.ReactNode
} & ({ value: number; text?: never } | { value?: never; text: string })

/** Célula da grade de métricas do período: rótulo, valor e contexto. */
export function MetricCard({ label, value, text, hint }: MetricCardProps) {
  return (
    <div className="flex min-w-0 flex-col justify-center gap-0.5 bg-card p-3 md:px-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      {value !== undefined ? (
        <Currency value={value} display animated className="truncate text-lg md:text-xl" />
      ) : (
        <span className="truncate font-display text-lg font-semibold md:text-xl" title={text}>
          {text}
        </span>
      )}
      <span className="truncate text-[11px] text-muted-foreground">{hint}</span>
    </div>
  )
}
