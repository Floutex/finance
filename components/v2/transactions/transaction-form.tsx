"use client"

import * as React from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2, Lock, SplitSquareHorizontal } from "lucide-react"

import { cn } from "@/components/v2/primitives/utils"
import { Button } from "@/components/v2/primitives/button"
import { Checkbox } from "@/components/v2/primitives/checkbox"
import { Input } from "@/components/v2/primitives/input"
import { Label } from "@/components/v2/primitives/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/v2/primitives/select"
import { Separator } from "@/components/v2/primitives/separator"
import { DatePicker, toISODate } from "@/components/v2/primitives/date-picker"
import { ParticipantPicker } from "@/components/v2/finance/participant-picker"
import { ReceiptUpload } from "@/components/v2/transactions/receipt-upload"
import { CategoryCombobox, EventCombobox } from "@/components/v2/transactions/category-combobox"
import {
  SplitSlider,
  reconcileShares,
} from "@/components/v2/transactions/split-slider"
import { isTouchDevice } from "@/hooks/use-media-query"
import { useCategories } from "@/hooks/use-categories"
import { useEvents } from "@/hooks/use-events"
import { useParticipants } from "@/hooks/use-participants"
import { normalizeNumber } from "@/lib/constants"
import { activeNamesOf, findActiveEvent } from "@/lib/v2/events"

const round2 = (n: number) => Math.round(n * 100) / 100

/** Build a shares map keyed by `participants` that sums to `total`, keeping the
 *  prior proportions when possible (equal split otherwise). */
function normalizeShares(
  prev: Record<string, number> | null,
  participants: string[],
  total: number
): Record<string, number> {
  if (participants.length === 0) return {}
  const base: Record<string, number> = {}
  let anyPrev = false
  for (const p of participants) {
    const v = prev?.[p]
    if (typeof v === "number" && v > 0) anyPrev = true
    base[p] = typeof v === "number" ? Math.max(0, v) : 0
  }
  const sum = participants.reduce((a, p) => a + base[p], 0)
  if (!anyPrev || sum <= 0) {
    const each = total / participants.length
    participants.forEach((p) => (base[p] = each))
  } else {
    const scale = total / sum
    participants.forEach((p) => (base[p] = base[p] * scale))
  }
  return reconcileShares(base, participants, total)
}

export type TransactionFormValues = {
  description: string
  category: string
  event: string
  paid_by: string
  date: string
  amount: string
  participants: string[]
  customShares: Record<string, number> | null
}

export type TransactionFormSubmit = {
  description: string
  category: string | null
  event: string | null
  /** Participantes com que o evento nasce, se for novo. */
  event_participants?: string[]
  paid_by: string
  date: string
  amount: number
  participants: string[]
  custom_shares: Record<string, number> | null
  receipt_file?: File | null
}

const schema = z.object({
  description: z.string().trim().min(1, "Descrição obrigatória"),
  category: z.string(),
  event: z.string(),
  paid_by: z.string().min(1, "Selecione quem pagou"),
  date: z.string().min(1, "Data obrigatória"),
  amount: z.string().refine((v) => normalizeNumber(v) !== null, "Valor inválido"),
  participants: z.array(z.string()).min(1, "Selecione pelo menos um participante"),
  customShares: z.record(z.number()).nullable(),
})

/** Data local: em UTC, depois das 21h em Brasília já seria amanhã. */
const todayISO = () => toISODate(new Date())

export const blankFormValues = (
  defaults: { paid_by?: string; participants?: string[] } = {}
): TransactionFormValues => ({
  description: "",
  category: "",
  event: "",
  paid_by: defaults.paid_by ?? "",
  date: todayISO(),
  amount: "",
  participants: defaults.participants ?? [],
  customShares: null,
})

type TransactionFormProps = {
  /** Initial values — for edit, pass the existing transaction's projection. */
  defaultValues: TransactionFormValues
  currentUser: string
  /** Optional initial receipt URL (shown as "current attachment" in edit mode). */
  existingReceiptUrl?: string | null
  /** Render the cancel button. */
  onCancel?: () => void
  /** Async submit. Resolve when persisted (the parent closes the sheet then). */
  onSubmit: (values: TransactionFormSubmit) => Promise<void>
  /** Conteúdo à esquerda dos botões do rodapé. */
  footerStart?: React.ReactNode
  /** Submit button label. Default "Salvar". */
  submitLabel?: string
  /** Compact mode — used in quick-add. Hides custom-shares & receipt upload. */
  compact?: boolean
  payerOptions?: { id: string; name: string }[]
  /**
   * Whether the user may choose who paid.
   */
  canEditPayer?: boolean
  /** Whether the user may create new categories ad-hoc in the combobox. */
  allowCreateCategory?: boolean
  /** Começa no evento ativo, e escolher um evento troca os participantes. */
  fillFromEvent?: boolean
  className?: string
}

export function TransactionForm({
  defaultValues,
  currentUser,
  existingReceiptUrl,
  onCancel,
  onSubmit,
  footerStart,
  submitLabel = "Salvar",
  compact = false,
  payerOptions,
  canEditPayer = true,
  allowCreateCategory = true,
  fillFromEvent = false,
  className,
}: TransactionFormProps) {
  const { categories } = useCategories()
  const { events, openEvents, loading: eventsLoading } = useEvents()
  const { active: participants } = useParticipants()
  const payers = payerOptions ?? participants
  const [receiptFile, setReceiptFile] = React.useState<File | null>(null)
  const [saveEventPeople, setSaveEventPeople] = React.useState(true)
  const [submitError, setSubmitError] = React.useState<string | null>(null)

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onSubmit",
  })

  const formParticipants = watch("participants")
  const formAmount = watch("amount")
  const formCustomShares = watch("customShares")
  const formPaidBy = watch("paid_by")
  const formEvent = watch("event")

  const fromEvent = fillFromEvent
    ? activeNamesOf(events.find((e) => e.name === formEvent), participants)
    : []
  const matchesEvent =
    fromEvent.length > 0 &&
    fromEvent.length === formParticipants.length &&
    fromEvent.every((n) => formParticipants.includes(n))
  const isNewEvent =
    !eventsLoading &&
    formEvent !== "" &&
    formEvent !== defaultValues.event &&
    !events.some((e) => e.name === formEvent)

  const totalAmount = React.useMemo(
    () => normalizeNumber(formAmount) ?? 0,
    [formAmount]
  )
  const customSplitEnabled = formCustomShares !== null

  const customSharesSum = React.useMemo(() => {
    if (!formCustomShares) return 0
    return Object.values(formCustomShares).reduce((a, b) => a + b, 0)
  }, [formCustomShares])

  const customSplitValid =
    !customSplitEnabled ||
    (totalAmount > 0 && Math.abs(customSharesSum - totalAmount) < 0.01)

  // Keep custom shares consistent: re-key to the current participants and
  // re-scale to the current total, preserving proportions. Idempotent, so it
  // doesn't fight the slider's own (already-normalized) updates.
  React.useEffect(() => {
    if (!formCustomShares || totalAmount <= 0) return
    const next = normalizeShares(formCustomShares, formParticipants, totalAmount)
    const changed =
      Object.keys(next).length !== Object.keys(formCustomShares).length ||
      formParticipants.some(
        (p) => round2(next[p] ?? 0) !== round2(formCustomShares[p] ?? -1)
      )
    if (changed) setValue("customShares", next, { shouldDirty: true })
  }, [formParticipants, totalAmount, formCustomShares, setValue])

  const replaceParticipants = React.useCallback(
    (next: string[]) => {
      setValue("participants", next, { shouldValidate: true, shouldDirty: true })
      // As partes manuais eram de outro grupo: recomeça da divisão igual.
      if (getValues("customShares")) {
        const total = normalizeNumber(getValues("amount")) ?? 0
        setValue(
          "customShares",
          total > 0 ? normalizeShares(null, next, total) : null,
          { shouldDirty: true }
        )
      }
    },
    [getValues, setValue]
  )

  const handleEventChange = (name: string) => {
    setValue("event", name, { shouldDirty: true })
    if (!fillFromEvent) return
    const next = activeNamesOf(events.find((e) => e.name === name), participants)
    if (next.length > 0) replaceParticipants(next)
    // Tirou o evento: as pessoas que vieram dele saem junto.
    else if (!name && matchesEvent) replaceParticipants(defaultValues.participants)
  }

  // Transação nova já começa no evento ativo, se nada foi escolhido antes de
  // os eventos carregarem.
  const activeEvent =
    fillFromEvent && !eventsLoading && participants.length > 0
      ? findActiveEvent(events, currentUser)
      : null
  const activeApplied = React.useRef(false)
  React.useEffect(() => {
    if (!activeEvent || activeApplied.current) return
    activeApplied.current = true
    const untouched =
      !getValues("event") &&
      getValues("participants").join() === defaultValues.participants.join()
    if (!untouched) return
    setValue("event", activeEvent.name)
    replaceParticipants(activeNamesOf(activeEvent, participants))
  }, [activeEvent, participants, defaultValues.participants, getValues, setValue, replaceParticipants])

  const handleToggleCustomSplit = () => {
    if (customSplitEnabled) {
      setValue("customShares", null, { shouldDirty: true })
    } else {
      if (formParticipants.length === 0 || totalAmount <= 0) return
      setValue(
        "customShares",
        normalizeShares(null, formParticipants, totalAmount),
        { shouldDirty: true }
      )
    }
  }

  const onValid = handleSubmit(async (values) => {
    setSubmitError(null)
    // Involvement check (mirrors legacy rule)
    if (
      !values.participants.includes(currentUser) &&
      values.paid_by !== currentUser
    ) {
      setSubmitError(
        "Você não pode criar/editar uma transação sem estar envolvido (como pagador ou participante)."
      )
      return
    }
    if (!customSplitValid) {
      setSubmitError("A soma das partes precisa ser igual ao valor total.")
      return
    }
    try {
      await onSubmit({
        description: values.description.trim(),
        category: values.category.trim() || null,
        event: values.event.trim() || null,
        event_participants:
          isNewEvent && saveEventPeople ? values.participants : undefined,
        paid_by: values.paid_by.trim(),
        date: values.date,
        amount: normalizeNumber(values.amount)!,
        participants: values.participants,
        custom_shares: values.customShares,
        receipt_file: receiptFile,
      })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Falha ao salvar.")
    }
  })

  return (
    <form
      onSubmit={onValid}
      noValidate
      className={cn("flex min-h-0 flex-1 flex-col", className)}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-3 md:gap-5 md:px-6 md:py-4">
        <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0 md:gap-4">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="description">Descrição</Label>
            <Input
              id="description"
              autoComplete="off"
              enterKeyHint="next"
              placeholder="Ex.: Mercado, jantar, conta de luz"
              onKeyDown={(e) => {
                if (e.key !== "Enter" || !isTouchDevice()) return
                e.preventDefault()
                setFocus("amount")
              }}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="amount">Valor total</Label>
            <Input
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              {...register("amount")}
            />
            {errors.amount && (
              <p className="text-xs text-destructive">{errors.amount.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="date">Data</Label>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <DatePicker
                  id="date"
                  value={field.value}
                  onChange={field.onChange}
                  aria-label="Data"
                />
              )}
            />
            {errors.date && (
              <p className="text-xs text-destructive">{errors.date.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="paid_by">Pago por</Label>
            {canEditPayer ? (
              <Controller
                control={control}
                name="paid_by"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="paid_by">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {payers.map((m) => (
                        <SelectItem key={m.id} value={m.name}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            ) : (
              <>
                <div
                  id="paid_by"
                  className="flex h-9 items-center gap-2 max-md:h-11 rounded-md border border-input bg-muted/30 px-3 text-sm"
                >
                  <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{formPaidBy || currentUser}</span>
                </div>
                <p className="text-[11px] leading-tight text-muted-foreground max-md:sr-only">
                  Sem permissão para registrar em nome de outra pessoa.
                </p>
              </>
            )}
            {errors.paid_by && (
              <p className="text-xs text-destructive">
                {errors.paid_by.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category">Categoria</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <CategoryCombobox
                  id="category"
                  value={field.value}
                  onChange={field.onChange}
                  categories={categories}
                  allowCreate={allowCreateCategory}
                />
              )}
            />
          </div>

          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="event">Evento</Label>
            <Controller
              control={control}
              name="event"
              render={({ field }) => (
                <EventCombobox
                  id="event"
                  value={field.value}
                  onChange={handleEventChange}
                  events={openEvents}
                />
              )}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label>Participantes</Label>
            {matchesEvent && (
              <span className="truncate text-xs text-muted-foreground">
                Do evento {formEvent}
              </span>
            )}
          </div>
          <ParticipantPicker
            participants={participants}
            value={formParticipants}
            onChange={(next) =>
              setValue("participants", next, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          />
          {isNewEvent && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground max-md:min-h-11">
              <Checkbox
                checked={saveEventPeople}
                onCheckedChange={(c) => setSaveEventPeople(c === true)}
              />
              Salvar estes participantes no evento novo
            </label>
          )}
          {errors.participants && (
            <p className="text-xs text-destructive">
              {errors.participants.message as string}
            </p>
          )}
        </div>

        {!compact && formParticipants.length >= 2 && (
          <>
            <Separator />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Divisão personalizada</p>
                  <p className="text-xs text-muted-foreground max-md:hidden">
                    Por padrão divide igualmente entre os participantes.
                  </p>
                </div>
                <Button
                  type="button"
                  variant={customSplitEnabled ? "secondary" : "outline"}
                  size="sm"
                  onClick={handleToggleCustomSplit}
                  disabled={!customSplitEnabled && totalAmount <= 0}
                >
                  <SplitSquareHorizontal />
                  {customSplitEnabled ? "Manual" : "Dividir manualmente"}
                </Button>
              </div>
              {customSplitEnabled && formCustomShares && (
                <div className="space-y-3 rounded-md border border-border bg-background/40 p-3">
                  <p className="text-xs text-muted-foreground">
                    Arraste as divisórias ou edite o valor/%. A soma trava sempre no
                    total.
                  </p>
                  <SplitSlider
                    participants={formParticipants}
                    shares={formCustomShares}
                    total={totalAmount}
                    participantsMeta={participants}
                    onChange={(next) =>
                      setValue("customShares", next, { shouldDirty: true })
                    }
                  />
                  <div
                    className={cn(
                      "flex items-center justify-between border-t border-border pt-2 text-xs",
                      customSplitValid ? "text-muted-foreground" : "text-destructive"
                    )}
                  >
                    <span>Total distribuído</span>
                    <span className="tabular-nums">
                      {customSharesSum.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}{" "}
                      /{" "}
                      {totalAmount.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {!compact && (
          <>
            <Separator />
            <div className="space-y-1.5">
              <Label>Comprovante</Label>
              <ReceiptUpload
                value={receiptFile}
                onChange={setReceiptFile}
                existingUrl={existingReceiptUrl}
              />
            </div>
          </>
        )}
      </div>

      <div className="space-y-2 border-t border-border px-4 pb-[calc(0.75rem+var(--safe-b))] pt-3 md:px-6 md:pb-4">
        {submitError && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {submitError}
          </p>
        )}

        <div className="flex items-center gap-2 md:justify-end">
          {footerStart}
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              className="max-md:h-11 max-md:flex-1"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
          )}
          <Button type="submit" className="max-md:h-11 max-md:flex-[2]" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
