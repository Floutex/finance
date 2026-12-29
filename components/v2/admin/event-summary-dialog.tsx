"use client"

import * as React from "react"
import { Copy, Flag, Loader2, MessageCircle, RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/v2/primitives/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/v2/primitives/dialog"
import { Skeleton } from "@/components/v2/primitives/skeleton"
import { useMonthlyIncomes } from "@/hooks/use-monthly-incomes"
import { useTransactions } from "@/hooks/use-transactions"
import { buildEventSummary } from "@/lib/v2/events"

type EventSummaryDialogProps = {
  name: string
  closed: boolean
  pending: boolean
  onClose: () => void
  /** Encerra o evento, ou reabre se já estiver encerrado. */
  onToggleClosed: () => void
}

export function EventSummaryDialog({
  name,
  closed,
  pending,
  onClose,
  onToggleClosed,
}: EventSummaryDialogProps) {
  const { transactions, error, reload } = useTransactions()
  const { incomes, loading: incomesLoading, error: incomesError } = useMonthlyIncomes()
  const [fresh, setFresh] = React.useState(false)

  // O cache pode ser de antes dos últimos lançamentos dos outros.
  React.useEffect(() => {
    reload()
      .catch(() => {})
      .finally(() => setFresh(true))
  }, [reload])

  const loading = !fresh || incomesLoading
  const failed = Boolean(error || incomesError)
  const text = loading || failed ? "" : buildEventSummary(name, transactions, incomes)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Resumo copiado.")
    } catch {
      toast.error("Não foi possível copiar.")
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && !pending) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{closed ? `Resumo de ${name}` : `Encerrar ${name}`}</DialogTitle>
          <DialogDescription>
            {closed
              ? "Evento encerrado: não aparece mais nas sugestões."
              : "Ao encerrar, o evento sai das sugestões. As transações e o filtro continuam."}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <Skeleton className="h-48 w-full rounded-md" />
        ) : failed ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            Não foi possível carregar as transações para o resumo.
          </p>
        ) : (
          <pre
            data-testid="event-summary"
            className="max-h-[45vh] overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-background/40 p-3 font-sans text-sm"
          >
            {text}
          </pre>
        )}

        {text && (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={copy}>
              <Copy />
              Copiar
            </Button>
            <Button variant="outline" asChild>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(text)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle />
                WhatsApp
              </a>
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            {closed ? "Fechar" : "Cancelar"}
          </Button>
          <Button
            variant={closed ? "outline" : "default"}
            onClick={onToggleClosed}
            disabled={pending}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : closed ? (
              <RotateCcw />
            ) : (
              <Flag />
            )}
            {closed ? "Reabrir evento" : "Encerrar evento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
