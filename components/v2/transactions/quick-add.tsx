"use client"

import * as React from "react"
import { Loader2, Sparkles } from "lucide-react"

import { cn } from "@/components/v2/primitives/utils"
import { Button } from "@/components/v2/primitives/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/v2/primitives/dialog"
import { useQuickAction } from "@/lib/v2/quick-actions"
import { toISODate } from "@/components/v2/primitives/date-picker"
import { isTouchDevice } from "@/hooks/use-media-query"
import { useParticipants } from "@/hooks/use-participants"
import { useEvents } from "@/hooks/use-events"
import { ActiveEventChip } from "@/components/v2/transactions/active-event-chip"
import { activeNamesOf, findActiveEvent } from "@/lib/v2/events"

type CreatePayload = {
  description: string
  category: string | null
  event?: string | null
  paid_by: string
  date: string
  amount: number
  participants: string[]
  custom_shares: Record<string, number> | null
  receipt_file?: File | null
}

type QuickAddProps = {
  currentUser: string
  defaultParticipants: string[]
  /** Persiste uma ou várias transações de uma vez (mesma lógica do formulário). */
  onCreateMany: (payloads: CreatePayload[]) => Promise<void>
  /**
   * Quem pode ser "pago por". Default = membros. Convidados passam só o próprio
   * nome para registrarem o que eles pagaram.
   */
  payerNames?: string[]
}

/**
 * Cmd+K: digite um ou vários gastos em linguagem natural ("mercado 80, uber 25
 * ontem com a Ana"), aperte Enter e a IA extrai e cria todas as transações num
 * único disparo — sem perguntas de follow-up. Falha → mensagem curta.
 */
export function QuickAdd({
  currentUser,
  defaultParticipants,
  onCreateMany,
  payerNames,
}: QuickAddProps) {
  const { active } = useParticipants()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [skipEvent, setSkipEvent] = React.useState(false)
  const { events } = useEvents(open)
  const activeEvent = skipEvent ? null : findActiveEvent(events, currentUser)
  const inputRef = React.useRef<HTMLTextAreaElement>(null)

  useQuickAction("quick", () => setOpen(true))

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  React.useEffect(() => {
    if (!open) {
      setQuery("")
      setErrorMsg(null)
      setPending(false)
      setSkipEvent(false)
    } else {
      const t = setTimeout(() => inputRef.current?.focus(), 0)
      return () => clearTimeout(t)
    }
  }, [open])

  async function submit() {
    const text = query.trim()
    if (!text || pending) return
    setPending(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/quick-add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          currentUser,
          members: payerNames ?? active.map((p) => p.name),
          participants: active.map((p) => p.name),
          defaultParticipants: activeEvent
            ? activeNamesOf(activeEvent, active)
            : defaultParticipants,
          today: toISODate(new Date()),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        transactions?: {
          description: string
          amount: number
          date: string
          paid_by: string
          category: string | null
          participants: string[]
        }[]
      }

      if (!res.ok || !data.ok || !data.transactions?.length) {
        setErrorMsg(data.error || `Falha ao processar (HTTP ${res.status}).`)
        return
      }

      await onCreateMany(
        data.transactions.map((t) => ({
          description: t.description,
          category: t.category,
          event: activeEvent?.name ?? null,
          paid_by: t.paid_by,
          date: t.date,
          amount: t.amount,
          participants: t.participants,
          custom_shares: null,
          receipt_file: null,
        }))
      )
      // handleCreateMany já mostra o toast de resumo; fecha o palette.
      setOpen(false)
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Falha ao adicionar.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent hideClose className="shadow-2xl max-md:p-0 md:max-w-2xl md:overflow-hidden md:p-0">
        <DialogTitle className="sr-only">Adicionar gastos com IA</DialogTitle>
        <div className="flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground max-md:rounded-t-2xl">
          {/* Input row */}
          <div className="flex items-start border-b border-border px-3 [&>svg]:mt-3.5">
            {pending ? (
              <Loader2 className="mr-2 size-4 shrink-0 animate-spin text-primary" />
            ) : (
              <Sparkles className="mr-2 size-4 shrink-0 text-primary opacity-80" />
            )}
            <textarea
              rows={isTouchDevice() ? 3 : 1}
              enterKeyHint="send"
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder="Adicionar gastos: ex. “mercado 80, uber 25 ontem com a Ana”"
              disabled={pending}
              className={cn(
                "flex w-full resize-none rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
              )}
            />
          </div>

          {/* Status area */}
          <div className="flex flex-col gap-3 p-4 pb-[calc(1rem+var(--safe-b))] md:pb-4">
            {activeEvent && !pending && (
              <ActiveEventChip
                name={activeEvent.name}
                onRemove={() => setSkipEvent(true)}
              />
            )}
            {pending ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Adicionando…
              </div>
            ) : errorMsg ? (
              <p className="text-sm text-destructive">{errorMsg}</p>
            ) : (
              <p className="text-center text-sm text-muted-foreground">
                Descreva um ou vários gastos. A IA cria as transações pra você.
              </p>
            )}
            <Button
              type="button"
              className="h-11 md:hidden"
              onClick={submit}
              disabled={pending || !query.trim()}
            >
              Adicionar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
