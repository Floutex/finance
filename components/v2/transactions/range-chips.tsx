"use client"

import { cn } from "@/components/v2/primitives/utils"
import {
  RANGES,
  RANGE_LABELS,
  type TransactionsToolbarValue,
} from "@/components/v2/transactions/transactions-toolbar"

type RangeChipsProps = {
  value: TransactionsToolbarValue
  onChange: (next: TransactionsToolbarValue) => void
  disabled?: boolean
}

/** Período rápido em largura total, para o celular. */
export function RangeChips({ value, onChange, disabled }: RangeChipsProps) {
  const noPeriod = !value.start && !value.end
  const active = value.activeRange ?? (noPeriod ? "ALL" : null)

  return (
    <div className="grid flex-1 grid-cols-5 rounded-md bg-muted p-0.5">
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          disabled={disabled}
          aria-pressed={active === r}
          onClick={() => onChange({ ...value, start: "", end: "", activeRange: r })}
          className={cn(
            "h-9 rounded text-xs font-medium text-muted-foreground transition-colors disabled:opacity-50",
            active === r && "bg-background text-foreground"
          )}
        >
          {RANGE_LABELS[r]}
        </button>
      ))}
    </div>
  )
}
