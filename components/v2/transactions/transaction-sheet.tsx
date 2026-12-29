"use client"

import * as React from "react"
import { Trash2 } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/v2/primitives/dialog"
import { Button } from "@/components/v2/primitives/button"
import { isTouchDevice } from "@/hooks/use-media-query"
import {
  TransactionForm,
  blankFormValues,
  type TransactionFormValues,
  type TransactionFormSubmit,
} from "@/components/v2/transactions/transaction-form"
import type { Tables } from "@/lib/database.types"

type Transaction = Tables<"shared_transactions">

type TransactionSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** "create" or the transaction being edited. */
  mode: "create" | { transaction: Transaction }
  currentUser: string
  /** Defaults for create mode. */
  createDefaults?: Partial<TransactionFormValues>
  /** Persistence callback. The parent integrates with cache/toasts. */
  onSubmit: (values: TransactionFormSubmit) => Promise<void>
  /** Override "Pago por" options (defaults to active participants). */
  payerOptions?: { id: string; name: string }[]
  /** Whether the user may change who paid. */
  canEditPayer?: boolean
  /** Whether the user may create new categories ad-hoc in the combobox. */
  allowCreateCategory?: boolean
  /** Só na edição, e só para quem pode excluir esta transação. */
  onDelete?: () => void
}

export function TransactionSheet({
  open,
  onOpenChange,
  mode,
  currentUser,
  createDefaults,
  onSubmit,
  payerOptions,
  canEditPayer = true,
  allowCreateCategory = true,
  onDelete,
}: TransactionSheetProps) {
  const initial = React.useMemo<TransactionFormValues>(() => {
    if (mode === "create") {
      return {
        ...blankFormValues({
          paid_by: createDefaults?.paid_by ?? currentUser,
          participants:
            createDefaults?.participants ?? (currentUser ? [currentUser] : []),
        }),
        ...createDefaults,
      }
    }
    const t = mode.transaction
    return {
      description: t.description ?? "",
      category: t.category ?? "",
      event: t.event ?? "",
      paid_by: t.paid_by ?? "",
      date: t.date,
      amount: t.amount !== null ? String(t.amount).replace(".", ",") : "",
      participants: t.participants ?? [],
      customShares:
        (t.custom_shares as Record<string, number> | null) ?? null,
    }
  }, [mode, createDefaults, currentUser])

  const isEdit = mode !== "create"
  const existingReceiptUrl = isEdit ? mode.transaction.receipt_url : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex flex-col gap-0 overflow-hidden max-md:overflow-hidden max-md:p-0 md:max-h-[90vh] md:max-w-xl md:p-0"
        onOpenAutoFocus={(e) => {
          // Ao editar, abrir o teclado de cara esconderia metade dos campos.
          if (isEdit && isTouchDevice()) e.preventDefault()
        }}
      >
        <DialogHeader className="px-4 pb-1 pt-4 md:px-6 md:pt-6">
          <DialogTitle>
            {isEdit ? "Editar transação" : "Nova transação"}
          </DialogTitle>
          <DialogDescription className="max-md:sr-only">
            {isEdit
              ? "Ajuste os dados da transação. Sua alteração fica registrada no audit log."
              : "Registre uma despesa compartilhada. Valores aceitam vírgula ou ponto."}
          </DialogDescription>
        </DialogHeader>
          <TransactionForm
            key={isEdit ? mode.transaction.id : "create"}
            defaultValues={initial}
            currentUser={currentUser}
            existingReceiptUrl={existingReceiptUrl}
            payerOptions={payerOptions}
            canEditPayer={canEditPayer}
            allowCreateCategory={allowCreateCategory}
            fillFromEvent={!isEdit}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (values) => {
              await onSubmit(values)
              onOpenChange(false)
            }}
            submitLabel={isEdit ? "Salvar" : "Adicionar"}
            footerStart={
              isEdit && onDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive max-md:size-11 md:mr-auto"
                  aria-label="Excluir transação"
                  onClick={onDelete}
                >
                  <Trash2 />
                </Button>
              ) : undefined
            }
          />
      </DialogContent>
    </Dialog>
  )
}
