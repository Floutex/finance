"use client"

import * as React from "react"
import { CheckSquare, Pencil, SlidersHorizontal, Trash2, X } from "lucide-react"

import { cn } from "@/components/v2/primitives/utils"
import { Button } from "@/components/v2/primitives/button"
import { Separator } from "@/components/v2/primitives/separator"

type BulkActionsBarProps = {
  count: number
  onQuickEdit: () => void
  onAdvancedEdit: () => void
  onDelete: () => void
  onClear: () => void
  className?: string
}

/**
 * Floating bar at the bottom of the dashboard that appears when one or more
 * transactions are selected. Operations open dedicated dialogs.
 */
export function BulkActionsBar({
  count,
  onQuickEdit,
  onAdvancedEdit,
  onDelete,
  onClear,
  className,
}: BulkActionsBarProps) {
  if (count === 0) return null
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[calc(var(--bottom-nav)+var(--safe-b)+0.75rem)] z-40 flex justify-center px-4 md:bottom-6",
        className
      )}
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border bg-popover px-2 py-1.5 text-sm shadow-2xl md:gap-2 md:px-3">
        <span className="flex items-center gap-2 pl-1 pr-2">
          <CheckSquare className="size-4 text-primary" />
          <span className="tabular-nums">
            {count}{" "}
            <span className="max-md:sr-only">
              {count === 1 ? "selecionada" : "selecionadas"}
            </span>
          </span>
        </span>
        <Separator orientation="vertical" className="h-6" />
        <Button variant="ghost" size="sm" onClick={onQuickEdit}>
          <Pencil />
          <span className="max-md:sr-only">Edição rápida</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={onAdvancedEdit}>
          <SlidersHorizontal />
          <span className="max-md:sr-only">Avançada</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 />
          <span className="max-md:sr-only">Excluir</span>
        </Button>
        <Separator orientation="vertical" className="h-6" />
        <Button variant="ghost" size="icon" onClick={onClear} aria-label="Limpar seleção">
          <X className="size-4" />
        </Button>
      </div>
    </div>
  )
}
