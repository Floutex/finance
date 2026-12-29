"use client"

import * as React from "react"

import { Button } from "@/components/v2/primitives/button"
import { TransactionCard } from "@/components/v2/transactions/transaction-card"
import type { Tables } from "@/lib/database.types"
import type { Participant } from "@/lib/participants-cache"

type Transaction = Tables<"shared_transactions">

type MobileTransactionsListProps = {
  transactions: Transaction[]
  participants: Participant[]
  /** Selection by id. */
  selection?: Record<string, boolean>
  /** Em modo de seleção, tocar na linha marca em vez de abrir. */
  selecting?: boolean
  onToggleSelect?: (id: string, next: boolean) => void
  onRowClick?: (transaction: Transaction) => void
  pageSize?: number
  /** Substitui o "carregar mais" (ex.: link para a página completa). */
  footer?: React.ReactNode
}

/**
 * Listing for mobile, replacing the TransactionsTable below `md`. Pagination is
 * "load more" since infinite-scroll requires more plumbing than we need here.
 */
export function MobileTransactionsList({
  transactions,
  participants,
  selection = {},
  selecting = false,
  onToggleSelect,
  onRowClick,
  pageSize = 20,
  footer,
}: MobileTransactionsListProps) {
  const [visible, setVisible] = React.useState(pageSize)
  React.useEffect(() => setVisible(pageSize), [pageSize, transactions.length])

  if (transactions.length === 0) {
    return (
      <div className="surface-1 rounded-lg px-4 py-8 text-center text-sm text-muted-foreground">
        Nenhuma transação no período selecionado.
      </div>
    )
  }

  const remaining = transactions.length - visible

  return (
    <div className="flex flex-col gap-3">
      <ul className="surface-1 divide-y divide-border overflow-hidden rounded-lg">
        {transactions.slice(0, visible).map((t) => (
          <li key={t.id}>
            <TransactionCard
              transaction={t}
              participants={participants}
              selecting={selecting}
              selected={!!selection[t.id]}
              onClick={() =>
                selecting ? onToggleSelect?.(t.id, !selection[t.id]) : onRowClick?.(t)
              }
            />
          </li>
        ))}
      </ul>
      {footer ??
        (remaining > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setVisible((v) => v + pageSize)}
          >
            Carregar mais ({remaining} restantes)
          </Button>
        ))}
    </div>
  )
}
