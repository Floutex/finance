"use client"

import * as React from "react"
import { format, isThisYear, parseISO } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Check, Paperclip } from "lucide-react"

import { cn } from "@/components/v2/primitives/utils"
import { Currency } from "@/components/v2/finance/currency"
import { ParticipantAvatar } from "@/components/v2/finance/participant-avatar"
import { ParticipantStack } from "@/components/v2/finance/participant-stack"
import type { Tables } from "@/lib/database.types"
import type { Participant } from "@/lib/participants-cache"

type Transaction = Tables<"shared_transactions">

type TransactionCardProps = {
  transaction: Transaction
  participants: Participant[]
  /** Modo de seleção: o avatar vira caixa de marcar. */
  selecting?: boolean
  selected?: boolean
  onClick?: () => void
}

/** Linha de transação no celular: quem pagou, o quê, quanto e entre quem. */
export function TransactionCard({
  transaction,
  participants,
  selecting,
  selected,
  onClick,
}: TransactionCardProps) {
  const date = parseISO(transaction.date)
  const meta = [
    format(date, isThisYear(date) ? "dd MMM" : "dd MMM yy", { locale: ptBR }),
    transaction.paid_by,
    transaction.category?.trim(),
    transaction.event?.trim(),
  ].filter(Boolean)

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selecting ? !!selected : undefined}
      className={cn(
        "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors active:bg-accent/60",
        selected && "bg-accent/60"
      )}
    >
      {selecting ? (
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full border border-input",
            selected && "border-primary bg-primary text-primary-foreground"
          )}
        >
          {selected && <Check className="size-4" />}
        </span>
      ) : (
        <ParticipantAvatar name={transaction.paid_by} participants={participants} />
      )}

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {transaction.description?.trim() || "Sem descrição"}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{meta.join(" · ")}</span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1">
        <Currency value={transaction.amount ?? 0} className="text-sm font-medium" />
        <span className="flex items-center gap-1.5">
          {transaction.receipt_url && (
            <Paperclip className="size-3 text-muted-foreground" aria-label="Com comprovante" />
          )}
          <ParticipantStack
            names={transaction.participants ?? []}
            participants={participants}
            size="xs"
            max={4}
          />
        </span>
      </span>
    </button>
  )
}
