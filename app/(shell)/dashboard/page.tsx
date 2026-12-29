"use client"

import * as React from "react"
import { Plus, ScanLine, Sparkles } from "lucide-react"
import type { RowSelectionState } from "@tanstack/react-table"
import dynamic from "next/dynamic"

import { useTransactions } from "@/hooks/use-transactions"
import { useParticipants } from "@/hooks/use-participants"
import { useMonthlyIncomes } from "@/hooks/use-monthly-incomes"
import { useSessionUser } from "@/hooks/use-session-user"
import { useDashboardData } from "@/hooks/use-dashboard-data"
import { useDashboardMutations } from "@/hooks/use-dashboard-mutations"
import { useUserPermissions } from "@/hooks/use-user-permissions"
import { useHotkeys } from "@/hooks/use-hotkeys"

import { Button } from "@/components/v2/primitives/button"
import { Skeleton } from "@/components/v2/primitives/skeleton"
import { DashboardOverview } from "@/components/v2/finance/dashboard-overview"
import { MobileFiltersSheet } from "@/components/v2/transactions/mobile-filters-sheet"
import { RangeChips } from "@/components/v2/transactions/range-chips"
import { TransactionsWorkspace } from "@/components/v2/transactions/transactions-workspace"
import { TransactionSheet } from "@/components/v2/transactions/transaction-sheet"
import { TransactionRowActions } from "@/components/v2/transactions/transaction-row-actions"
import { DeleteTransactionDialog } from "@/components/v2/transactions/delete-transaction-dialog"
import { QuickAdd } from "@/components/v2/transactions/quick-add"
import { BulkActionsBar } from "@/components/v2/transactions/bulk-actions-bar"
import {
  BulkAdvancedEditDialog,
  BulkQuickEditDialog,
} from "@/components/v2/transactions/bulk-edit-dialogs"
import { emitQuickAction, useQuickAction } from "@/lib/v2/quick-actions"
import type { Tables } from "@/lib/database.types"

const ReceiptAnalyzeSheet = dynamic(
  () =>
    import("@/components/v2/transactions/receipt-analyze-sheet").then(
      (m) => m.ReceiptAnalyzeSheet
    ),
  { ssr: false }
)

type Transaction = Tables<"shared_transactions">

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return "Bom dia"
  if (h < 18) return "Boa tarde"
  return "Boa noite"
}

export default function DashboardPage() {
  const user = useSessionUser()
  const {
    transactions,
    loading: txLoading,
    updateCache,
    reload: reloadTransactions,
  } = useTransactions()
  const {
    active: participants,
    loading: pLoading,
  } = useParticipants()
  const { incomes, loading: incLoading } = useMonthlyIncomes()
  const { permissions } = useUserPermissions(user)

  const memberNames = React.useMemo(() => participants.map((p) => p.name), [participants])
  const isAdmin = permissions.isAdmin
  const canEditPayer = permissions.can_change_payer
  const canManageCategories = permissions.can_manage_categories
  const canDeleteOthers = permissions.can_delete_others_tx

  const {
    toolbar,
    setToolbar,
    fullDateRange,
    effectiveFilters,
    metrics,
    daysInPeriod,
  } = useDashboardData({
    transactions,
    monthlyIncomes: incomes,
    memberNames,
    currentUser: user,
  })

  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const selectedIds = React.useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]),
    [rowSelection]
  )

  const m = useDashboardMutations({
    currentUser: user,
    isAdmin,
    canDeleteOthers,
    filteredTransactions: metrics?.filteredTransactions,
    selectedIds,
    updateCache,
    reload: reloadTransactions,
    setRowSelection,
  })

  useQuickAction("create", () => m.setSheetMode("create"))
  useQuickAction("receipt", () => m.setReceiptOpen(true))

  useHotkeys(
    React.useMemo(
      () => [
        {
          key: "n",
          handler: (e) => {
            e.preventDefault()
            m.setSheetMode("create")
          },
        },
        {
          key: "/",
          handler: (e) => {
            const el = document.querySelector<HTMLInputElement>(
              'input[placeholder^="Buscar"]'
            )
            if (el) {
              e.preventDefault()
              el.focus()
            }
          },
        },
      ],
      [m]
    )
  )

  // Show the skeleton only until ALL caches have finished their first load.
  const initialLoadComplete =
    !!user && !txLoading && !pLoading && !incLoading && !!metrics
  const hasShownContentRef = React.useRef(false)
  if (initialLoadComplete) hasShownContentRef.current = true
  const isLoading = !hasShownContentRef.current

  // Drop selections that no longer exist (filters changed, etc.).
  React.useEffect(() => {
    if (selectedIds.length === 0) return
    const visible = new Set(metrics?.filteredTransactions.map((t) => t.id) ?? [])
    let stale = false
    const next: RowSelectionState = {}
    for (const id of selectedIds) {
      if (visible.has(id)) next[id] = true
      else stale = true
    }
    if (stale) setRowSelection(next)
  }, [metrics?.filteredTransactions, selectedIds])

  const defaultParticipants = React.useMemo(
    () => participants.map((p) => p.name),
    [participants]
  )

  const canDelete = React.useCallback(
    (t: Transaction) => isAdmin || canDeleteOthers || t.paid_by === user,
    [isAdmin, canDeleteOthers, user]
  )
  const editing =
    m.sheetMode && m.sheetMode !== "create" ? m.sheetMode.transaction : null

  const rowActionsRenderer = React.useCallback(
    (t: Transaction) => (
      <TransactionRowActions
        transaction={t}
        canDelete={canDelete(t)}
        onEdit={(transaction) =>
          m.setSheetMode({ kind: "edit", transaction })
        }
        onDelete={(transaction) => m.setPendingDelete(transaction)}
      />
    ),
    [canDelete, m]
  )

  return (
    <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-3 p-3 md:gap-5 md:px-8 md:py-6">
      <header className="flex flex-wrap items-center justify-between gap-4 max-md:sr-only">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {getGreeting()}
          {user ? `, ${user}` : ""}
        </h1>
        <div className="hidden items-center gap-2 md:flex">
          <Button variant="outline" onClick={() => m.setReceiptOpen(true)}>
            <ScanLine />
            Analisar recibo
          </Button>
          <Button variant="outline" onClick={() => emitQuickAction("quick")}>
            <Sparkles />
            <span>Quick-add</span>
            <kbd className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium md:inline-block">
              ⌘K
            </kbd>
          </Button>
          <Button onClick={() => m.setSheetMode("create")}>
            <Plus />
            Nova transação
          </Button>
        </div>
      </header>

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <DashboardOverview
            metrics={metrics!}
            currentUser={user!}
            effectiveFilters={effectiveFilters}
            daysInPeriod={daysInPeriod}
            periodControls={
              <div className="flex items-center gap-2 md:hidden">
                <RangeChips
                  value={toolbar}
                  onChange={setToolbar}
                  disabled={!fullDateRange.max}
                />
                <MobileFiltersSheet
                  value={toolbar}
                  onChange={setToolbar}
                  className="max-md:size-10"
                />
              </div>
            }
          />

          <TransactionsWorkspace
            transactions={metrics!.filteredTransactions}
            participants={participants}
            toolbar={toolbar}
            onToolbarChange={setToolbar}
            disabledQuickRange={!fullDateRange.max}
            enableSelection
            mobilePreview
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
            rowActions={rowActionsRenderer}
            onRowClick={(t) => m.setSheetMode({ kind: "edit", transaction: t })}
            heading={
              <h2 className="text-sm font-medium md:text-base md:font-semibold">
                Transações
              </h2>
            }
          />
        </>
      )}

      <BulkActionsBar
        count={selectedIds.length}
        onQuickEdit={() => m.setBulkQuickEditOpen(true)}
        onAdvancedEdit={() => m.setBulkAdvancedOpen(true)}
        onDelete={() => m.setBulkDeleteOpen(true)}
        onClear={() => setRowSelection({})}
      />

      <TransactionSheet
        open={m.sheetMode !== null}
        onOpenChange={(o) => {
          if (!o) m.setSheetMode(null)
        }}
        mode={
          m.sheetMode === "create"
            ? "create"
            : m.sheetMode
            ? { transaction: m.sheetMode.transaction }
            : "create"
        }
        currentUser={user ?? ""}
        canEditPayer={canEditPayer}
        allowCreateCategory={canManageCategories}
        createDefaults={{
          paid_by: user ?? undefined,
          participants: user ? [user] : [],
        }}
        onSubmit={async (values) => {
          if (m.sheetMode === "create" || m.sheetMode === null) {
            await m.handleCreate(values)
          } else {
            await m.handleEdit(m.sheetMode.transaction.id, values)
          }
        }}
        onDelete={
          editing && canDelete(editing)
            ? () => {
                m.setSheetMode(null)
                m.setPendingDelete(editing)
              }
            : undefined
        }
      />

      <DeleteTransactionDialog
        open={m.pendingDelete !== null}
        onOpenChange={(o) => {
          if (!o) m.setPendingDelete(null)
        }}
        label={m.pendingDelete?.description ?? undefined}
        pending={m.deleting}
        onConfirm={m.handleDelete}
      />

      <DeleteTransactionDialog
        open={m.bulkDeleteOpen}
        onOpenChange={m.setBulkDeleteOpen}
        count={selectedIds.length}
        pending={m.bulkPending}
        onConfirm={m.handleBulkDelete}
      />

      <BulkQuickEditDialog
        open={m.bulkQuickEditOpen}
        onOpenChange={m.setBulkQuickEditOpen}
        count={selectedIds.length}
        pending={m.bulkPending}
        onConfirm={m.handleBulkQuickEdit}
      />

      <BulkAdvancedEditDialog
        open={m.bulkAdvancedOpen}
        onOpenChange={m.setBulkAdvancedOpen}
        count={selectedIds.length}
        pending={m.bulkPending}
        onConfirm={m.handleBulkAdvancedEdit}
      />

      <ReceiptAnalyzeSheet
        open={m.receiptOpen}
        onOpenChange={m.setReceiptOpen}
        currentUser={user ?? ""}
        canEditPayer={canEditPayer}
        allowCreateCategory={canManageCategories}
        onSaved={m.handleReceiptSaved}
      />

      {user && (
        <QuickAdd
          currentUser={user}
          defaultParticipants={defaultParticipants}
          onCreateMany={m.handleCreateMany}
          payerNames={canEditPayer ? undefined : [user]}
        />
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid gap-3 md:gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="h-36 rounded-lg xl:h-64" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="hidden h-64 rounded-lg lg:block" />
      </div>
      <Skeleton className="h-96 rounded-lg" />
    </>
  )
}
