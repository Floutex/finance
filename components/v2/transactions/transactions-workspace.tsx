"use client"

import * as React from "react"
import Link from "next/link"
import { ListChecks, Search } from "lucide-react"
import type { RowSelectionState } from "@tanstack/react-table"

import type { Tables } from "@/lib/database.types"
import type { Participant } from "@/lib/participants-cache"

import { Button } from "@/components/v2/primitives/button"
import { Input } from "@/components/v2/primitives/input"
import { TransactionsTable } from "@/components/v2/transactions/transactions-table"
import {
  TransactionsToolbar,
  type TransactionsToolbarValue,
} from "@/components/v2/transactions/transactions-toolbar"
import { MobileTransactionsList } from "@/components/v2/transactions/mobile-transactions-list"
import { MobileFiltersSheet } from "@/components/v2/transactions/mobile-filters-sheet"

type Transaction = Tables<"shared_transactions">

export type TransactionsWorkspaceProps = {
  transactions: Transaction[]
  participants: Participant[]
  toolbar: TransactionsToolbarValue
  onToolbarChange: (next: TransactionsToolbarValue) => void
  /** Disable quick-range chips when there's not enough data yet. */
  disabledQuickRange?: boolean
  /** Optional row actions cell. */
  rowActions?: (transaction: Transaction) => React.ReactNode
  /** Enable a leading checkbox column on the desktop table. */
  enableSelection?: boolean
  rowSelection?: RowSelectionState
  onRowSelectionChange?: React.Dispatch<React.SetStateAction<RowSelectionState>>
  /** Click handler for mobile rows / optionally desktop. */
  onRowClick?: (transaction: Transaction) => void
  /** Optional subheading rendered above the toolbar (admin's /dashboard uses it). */
  heading?: React.ReactNode
  /** Items per page. Default 25. */
  pageSize?: number
  mobilePageSize?: number
  /** No celular mostra só as mais recentes, com link para a página completa. */
  mobilePreview?: boolean
}

const PREVIEW_ROWS = 6

export function TransactionsWorkspace({
  transactions,
  participants,
  toolbar,
  onToolbarChange,
  disabledQuickRange,
  rowActions,
  enableSelection,
  rowSelection,
  onRowSelectionChange,
  onRowClick,
  heading,
  pageSize,
  mobilePageSize,
  mobilePreview = false,
}: TransactionsWorkspaceProps) {
  const [selecting, setSelecting] = React.useState(false)
  const mobileSelection = (rowSelection ?? {}) as Record<string, boolean>
  const handleMobileToggle = React.useCallback(
    (id: string, next: boolean) => {
      if (!onRowSelectionChange) return
      onRowSelectionChange((prev) => {
        const out = { ...prev }
        if (next) out[id] = true
        else delete out[id]
        return out
      })
    },
    [onRowSelectionChange]
  )

  return (
    <section className="flex flex-col gap-3">
      {heading}
      <TransactionsToolbar
        value={toolbar}
        onChange={onToolbarChange}
        disabledQuickRange={disabledQuickRange}
      />
      {!mobilePreview && (
        <div className="flex items-center gap-2 md:hidden">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              enterKeyHint="search"
              aria-label="Buscar transações"
              placeholder="Buscar transações…"
              value={toolbar.search}
              onChange={(e) => onToolbarChange({ ...toolbar, search: e.target.value })}
              className="pl-9"
            />
          </div>
          <MobileFiltersSheet value={toolbar} onChange={onToolbarChange} />
          {enableSelection && (
            <Button
              type="button"
              variant={selecting ? "default" : "outline"}
              size="icon"
              className="max-md:size-11"
              aria-label={selecting ? "Concluir seleção" : "Selecionar várias"}
              aria-pressed={selecting}
              onClick={() => {
                if (selecting) onRowSelectionChange?.({})
                setSelecting(!selecting)
              }}
            >
              <ListChecks />
            </Button>
          )}
        </div>
      )}
      <div className="hidden md:block">
        <TransactionsTable
          transactions={transactions}
          participants={participants}
          enableSelection={enableSelection}
          rowSelection={rowSelection}
          onRowSelectionChange={onRowSelectionChange}
          rowActions={rowActions}
          onRowClick={onRowClick}
          pageSize={pageSize}
        />
      </div>
      <div className="md:hidden">
        <MobileTransactionsList
          transactions={transactions}
          participants={participants}
          selection={mobileSelection}
          selecting={selecting}
          onToggleSelect={handleMobileToggle}
          onRowClick={onRowClick}
          pageSize={mobilePreview ? PREVIEW_ROWS : mobilePageSize}
          footer={
            mobilePreview ? (
              <Button variant="outline" asChild>
                <Link href="/dashboard/transactions">Ver todas as transações</Link>
              </Button>
            ) : undefined
          }
        />
      </div>
    </section>
  )
}
