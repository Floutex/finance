"use client"

import * as React from "react"
import { Check, GitMerge, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/v2/primitives/button"
import { Input } from "@/components/v2/primitives/input"
import { Label } from "@/components/v2/primitives/label"
import { Badge } from "@/components/v2/primitives/badge"
import { Skeleton } from "@/components/v2/primitives/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/v2/primitives/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/v2/primitives/alert-dialog"
import { buttonVariants } from "@/components/v2/primitives/button"
import { cn } from "@/components/v2/primitives/utils"
import { EventRowMenu } from "@/components/v2/admin/event-row-menu"
import { EventSummaryDialog } from "@/components/v2/admin/event-summary-dialog"
import { ParticipantPicker } from "@/components/v2/finance/participant-picker"
import { ParticipantStack } from "@/components/v2/finance/participant-stack"
import { useParticipants } from "@/hooks/use-participants"
import { reloadTransactions } from "@/lib/transactions-cache"
import { upsertCategory, upsertEvent } from "@/lib/supabase"

type Item = {
  id: string | null
  name: string
  inTable: boolean
  usage: number
  participants: string[]
  active: boolean
  closed: boolean
}

type Action = { kind: "rename" | "merge"; from: string; to: string }

const KINDS = {
  category: {
    endpoint: "/api/admin/categories",
    create: (name: string) => upsertCategory(name),
    hasParticipants: false,
    title: "Categorias",
    newLabel: "Nova categoria",
    createLabel: "Criar categoria",
    filterPlaceholder: "Filtrar categorias…",
    noMatch: "Nenhuma categoria corresponde ao filtro.",
    empty: "Nenhuma categoria criada ainda.",
    orphan: "Órfã",
    orphanHint: "Usada em transações, mas fora da lista de categorias.",
    renamed: "Categoria renomeada.",
    merged: "Categorias mescladas.",
    deleted: "Categoria excluída.",
    created: "Categoria criada.",
    exists: "Categoria já existe.",
    renameTitle: "Renomear categoria",
    mergeTitle: "Mesclar categoria",
    mergeTarget: "Categoria destino",
    mergeInto: "em outra categoria, existente ou nova.",
    deleteTitle: "Excluir categoria?",
    example: "Ex.: Mercado",
  },
  event: {
    endpoint: "/api/admin/events",
    create: upsertEvent,
    hasParticipants: true,
    title: "Eventos",
    newLabel: "Novo evento",
    createLabel: "Criar evento",
    filterPlaceholder: "Filtrar eventos…",
    noMatch: "Nenhum evento corresponde ao filtro.",
    empty: "Nenhum evento criado ainda.",
    orphan: "Órfão",
    orphanHint: "Usado em transações, mas fora da lista de eventos.",
    renamed: "Evento renomeado.",
    merged: "Eventos mesclados.",
    deleted: "Evento excluído.",
    created: "Evento criado.",
    exists: "Evento já existe.",
    renameTitle: "Renomear evento",
    mergeTitle: "Mesclar evento",
    mergeTarget: "Evento destino",
    mergeInto: "em outro evento, existente ou novo.",
    deleteTitle: "Excluir evento?",
    example: "Ex.: Viagem Floripa",
  },
}

const PEOPLE_HINT =
  "Já vêm selecionados ao escolher este evento em uma transação nova."

const STATE_TOASTS = {
  activate: "Evento ativo: as transações novas dos participantes já vêm com ele.",
  deactivate: "Evento desativado.",
  close: "Evento encerrado.",
  reopen: "Evento reaberto.",
}

type Props = { actor: string; kind: keyof typeof KINDS }

export function LabelManager({ actor, kind }: Props) {
  const copy = KINDS[kind]
  const [items, setItems] = React.useState<Item[]>([])
  const [loading, setLoading] = React.useState(true)
  const [filter, setFilter] = React.useState("")
  const [action, setAction] = React.useState<Action | null>(null)
  const [actionPending, setActionPending] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<Item | null>(null)
  const [deletePending, setDeletePending] = React.useState(false)
  const [addOpen, setAddOpen] = React.useState(false)
  const [addName, setAddName] = React.useState("")
  const [addPending, setAddPending] = React.useState(false)
  const [addParticipants, setAddParticipants] = React.useState<string[]>([])
  const [people, setPeople] = React.useState<{ name: string; selected: string[] } | null>(null)
  const [peoplePending, setPeoplePending] = React.useState(false)
  const [summaryName, setSummaryName] = React.useState<string | null>(null)
  const [statePending, setStatePending] = React.useState(false)
  const { all: allParticipants, active: activeParticipants } = useParticipants()

  const load = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(copy.endpoint, { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Falha ao carregar")
      setItems(json.items)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao carregar")
    } finally {
      setLoading(false)
    }
  }, [copy.endpoint])

  React.useEffect(() => {
    load()
  }, [load])

  // Encerrados vão para o fim; o resto segue a ordem alfabética da API.
  const filtered = items
    .filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => Number(a.closed) - Number(b.closed))
  const summaryItem = items.find((c) => c.name === summaryName)

  const callApi = async (body: {
    action: string
    from: string
    to?: string
    participants?: string[]
  }) => {
    const res = await fetch(copy.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, actor }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Falha")
    return json
  }

  const changeState = async (name: string, next: keyof typeof STATE_TOASTS) => {
    setStatePending(true)
    try {
      await callApi({ action: next, from: name })
      toast.success(STATE_TOASTS[next])
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao atualizar.")
    } finally {
      setStatePending(false)
    }
  }

  const handleConfirmAction = async () => {
    if (!action) return
    const to = action.to.trim()
    if (!to || to === action.from) return
    setActionPending(true)
    try {
      await callApi({ action: action.kind, from: action.from, to })
      toast.success(
        action.kind === "rename" ? copy.renamed : copy.merged
      )
      await reloadTransactions()
      await load()
      setAction(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha.")
    } finally {
      setActionPending(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeletePending(true)
    try {
      await callApi({ action: "delete", from: deleteTarget.name })
      toast.success(copy.deleted)
      await load()
      setDeleteTarget(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao excluir.")
    } finally {
      setDeletePending(false)
    }
  }

  const handleSavePeople = async () => {
    if (!people) return
    setPeoplePending(true)
    try {
      await callApi({
        action: "participants",
        from: people.name,
        participants: people.selected,
      })
      toast.success("Participantes atualizados.")
      await load()
      setPeople(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao salvar.")
    } finally {
      setPeoplePending(false)
    }
  }

  const closeAdd = () => {
    setAddOpen(false)
    setAddName("")
    setAddParticipants([])
  }

  const handleAdd = async () => {
    const name = addName.trim()
    if (!name) return
    if (items.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      toast.error(copy.exists)
      return
    }
    setAddPending(true)
    try {
      const { error } = await copy.create(name, addParticipants)
      if (error) throw new Error(error.message)
      toast.success(copy.created)
      await load()
      closeAdd()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao criar.")
    } finally {
      setAddPending(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 py-4 md:gap-8 md:px-8 md:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground max-md:hidden">
            Admin
          </p>
          <h1 className="font-display text-xl font-semibold md:text-3xl tracking-tight">
            {copy.title}
          </h1>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus />
          {copy.newLabel}
        </Button>
      </header>

      <div className="surface-1 overflow-hidden rounded-lg">
        <div className="border-b border-border p-3">
          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={copy.filterPlaceholder}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-9 pl-8"
            />
          </div>
        </div>

        {loading ? (
          <ul className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="px-4 py-3">
                <Skeleton className="h-5 w-2/3" />
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            {filter ? copy.noMatch : copy.empty}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((cat) => (
              <li key={cat.name} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">{cat.name}</span>
                    {cat.active && <Badge className="px-1.5 py-0 text-[10px]">Ativo</Badge>}
                    {cat.closed && (
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        Encerrado
                      </Badge>
                    )}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {cat.usage} {cat.usage === 1 ? "transação" : "transações"}
                    {!cat.inTable && (
                      <Badge
                        variant="outline"
                        className="text-[10px] uppercase tracking-wider"
                        title={copy.orphanHint}
                      >
                        {copy.orphan}
                      </Badge>
                    )}
                    {cat.participants.length > 0 && (
                      <ParticipantStack
                        names={cat.participants}
                        participants={allParticipants}
                        max={5}
                        size="xs"
                      />
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {copy.hasParticipants ? (
                    <EventRowMenu
                      active={cat.active}
                      closed={cat.closed}
                      canDelete={cat.usage === 0}
                      onToggleActive={() =>
                        changeState(cat.name, cat.active ? "deactivate" : "activate")
                      }
                      onParticipants={() =>
                        setPeople({ name: cat.name, selected: cat.participants })
                      }
                      onSummary={() => setSummaryName(cat.name)}
                      onRename={() =>
                        setAction({ kind: "rename", from: cat.name, to: cat.name })
                      }
                      onMerge={() => setAction({ kind: "merge", from: cat.name, to: "" })}
                      onDelete={() => setDeleteTarget(cat)}
                    />
                  ) : (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8"
                        aria-label="Renomear"
                        onClick={() =>
                          setAction({ kind: "rename", from: cat.name, to: cat.name })
                        }
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8"
                        aria-label="Mesclar"
                        onClick={() => setAction({ kind: "merge", from: cat.name, to: "" })}
                      >
                        <GitMerge className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className={cn(
                          "size-8 text-muted-foreground hover:text-destructive",
                          cat.usage > 0 && "opacity-40"
                        )}
                        aria-label="Excluir"
                        title={
                          cat.usage > 0
                            ? "Em uso: renomeie ou mescle antes de excluir."
                            : undefined
                        }
                        disabled={cat.usage > 0}
                        onClick={() => setDeleteTarget(cat)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={action !== null}
        onOpenChange={(o) => {
          if (!o && !actionPending) setAction(null)
        }}
      >
        <DialogContent>
          {action && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {action.kind === "rename" ? copy.renameTitle : copy.mergeTitle}
                </DialogTitle>
                <DialogDescription>
                  {action.kind === "rename" ? (
                    <>
                      Todas as transações de <strong>{action.from}</strong> passam
                      a usar o novo nome.
                    </>
                  ) : (
                    <>
                      Mesclar <strong>{action.from}</strong> {copy.mergeInto}
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="cat-to">
                  {action.kind === "rename" ? "Novo nome" : copy.mergeTarget}
                </Label>
                <Input
                  id="cat-to"
                  autoFocus
                  list="all-cats-list"
                  value={action.to}
                  onChange={(e) =>
                    setAction((prev) => prev && { ...prev, to: e.target.value })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirmAction()
                  }}
                />
                <datalist id="all-cats-list">
                  {items
                    .filter((c) => c.name !== action.from)
                    .map((c) => (
                      <option key={c.name} value={c.name} />
                    ))}
                </datalist>
              </div>
              <DialogFooter>
                <Button
                  variant="ghost"
                  onClick={() => setAction(null)}
                  disabled={actionPending}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleConfirmAction}
                  disabled={
                    actionPending ||
                    !action.to.trim() ||
                    action.to.trim() === action.from
                  }
                >
                  {actionPending ? <Loader2 className="size-4 animate-spin" /> : <Check />}
                  {action.kind === "rename" ? "Renomear" : "Mesclar"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => {
          if (!o && !deletePending) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  <strong>{deleteTarget.name}</strong> sai da lista. Essa ação não
                  pode ser desfeita.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={cn(buttonVariants({ variant: "destructive" }))}
              disabled={deletePending}
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
            >
              {deletePending && <Loader2 className="size-4 animate-spin" />}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={people !== null}
        onOpenChange={(o) => {
          if (!o && !peoplePending) setPeople(null)
        }}
      >
        <DialogContent>
          {people && (
            <>
              <DialogHeader>
                <DialogTitle>Participantes de {people.name}</DialogTitle>
                <DialogDescription>
                  {PEOPLE_HINT} As transações já lançadas não mudam.
                </DialogDescription>
              </DialogHeader>
              <ParticipantPicker
                participants={allParticipants.filter(
                  (p) => !p.is_archived || people.selected.includes(p.name)
                )}
                value={people.selected}
                onChange={(selected) => setPeople({ ...people, selected })}
              />
              <DialogFooter>
                <Button
                  variant="ghost"
                  onClick={() => setPeople(null)}
                  disabled={peoplePending}
                >
                  Cancelar
                </Button>
                <Button onClick={handleSavePeople} disabled={peoplePending}>
                  {peoplePending ? <Loader2 className="size-4 animate-spin" /> : <Check />}
                  Salvar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {summaryItem && (
        <EventSummaryDialog
          name={summaryItem.name}
          closed={summaryItem.closed}
          pending={statePending}
          onClose={() => setSummaryName(null)}
          onToggleClosed={() =>
            changeState(summaryItem.name, summaryItem.closed ? "reopen" : "close")
          }
        />
      )}

      <Dialog
        open={addOpen}
        onOpenChange={(o) => {
          if (!o && !addPending) closeAdd()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{copy.newLabel}</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Nome</Label>
            <Input
              id="cat-name"
              autoFocus
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd()
              }}
              placeholder={copy.example}
            />
          </div>
          {copy.hasParticipants && (
            <div className="space-y-2">
              <Label>Participantes</Label>
              <ParticipantPicker
                participants={activeParticipants}
                value={addParticipants}
                onChange={setAddParticipants}
              />
              <p className="text-xs text-muted-foreground">{PEOPLE_HINT}</p>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={closeAdd}
              disabled={addPending}
            >
              Cancelar
            </Button>
            <Button onClick={handleAdd} disabled={addPending || !addName.trim()}>
              {addPending ? <Loader2 className="size-4 animate-spin" /> : <Plus />}
              {copy.createLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
