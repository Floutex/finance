import type { Tables } from "@/lib/database.types"
import { PENDING_MARKER, formatCurrency } from "@/lib/constants"
import { simplifyDebts } from "@/lib/debt-simplification"
import { balanceHolder, buildIncomeMap, calculateShares } from "@/lib/proportional-split"

export type EventRow = Tables<"events">

/** Evento ativo de que a pessoa participa; com mais de um, o ativado por último. */
export function findActiveEvent(events: EventRow[], user: string): EventRow | null {
  return (
    events
      .filter((e) => e.active_since && !e.closed_at && e.participants.includes(user))
      .sort((a, b) => b.active_since!.localeCompare(a.active_since!))[0] ?? null
  )
}

/** Participantes do evento que ainda estão ativos no grupo. */
export function activeNamesOf(
  event: EventRow | null | undefined,
  activeParticipants: { name: string }[]
): string[] {
  const names = event?.participants ?? []
  return activeParticipants.map((p) => p.name).filter((n) => names.includes(n))
}

const shortDate = (iso: string) => {
  const [y, m, d] = iso.split("-")
  return `${d}/${m}/${y.slice(2)}`
}

/** Resumo do evento em texto com a formatação do WhatsApp. */
export function buildEventSummary(
  name: string,
  allTransactions: Tables<"shared_transactions">[],
  incomes: Tables<"monthly_incomes">[]
): string {
  const transactions = allTransactions
    .filter((t) => t.event === name && t.paid_by !== PENDING_MARKER)
    .map((t) => ({
      paid_by: t.paid_by,
      amount: t.amount ?? 0,
      participants: t.participants ?? [],
      date: t.date,
      custom_shares: (t.custom_shares as Record<string, number> | null) ?? null,
    }))
  if (transactions.length === 0) return `*${name}*\nNenhuma despesa lançada.`

  const incomeMap = buildIncomeMap(
    incomes,
    Array.from(new Set(transactions.map((t) => t.date.slice(0, 7))))
  )
  const people = new Map<string, { paid: number; share: number }>()
  const add = (person: string, key: "paid" | "share", amount: number) => {
    const holder = balanceHolder(person)
    const row = people.get(holder) ?? { paid: 0, share: 0 }
    row[key] += amount
    people.set(holder, row)
  }
  let total = 0
  for (const t of transactions) {
    total += t.amount
    add(t.paid_by, "paid", t.amount)
    calculateShares(t, incomeMap.get(t.date.slice(0, 7)), t.custom_shares).forEach(
      (share, person) => add(person, "share", share)
    )
  }

  const dates = transactions.map((t) => t.date).sort()
  const first = shortDate(dates[0])
  const last = shortDate(dates[dates.length - 1])
  const count = transactions.length
  const debts = simplifyDebts(transactions, incomeMap)

  return [
    `*${name}*`,
    `${first === last ? first : `${first} a ${last}`} · ${count} ${count === 1 ? "despesa" : "despesas"}`,
    `Total: ${formatCurrency(total)}`,
    "",
    "*Por pessoa*",
    ...Array.from(people.entries())
      .sort((a, b) => b[1].share - a[1].share)
      .map(
        ([person, { paid, share }]) =>
          `${person}: gastou ${formatCurrency(share)}, pagou ${formatCurrency(paid)}`
      ),
    "",
    "*Acerto só deste evento*",
    ...(debts.length > 0
      ? debts.map((d) => `${d.from} paga ${formatCurrency(d.amount)} a ${d.to}`)
      : ["Ninguém deve nada."]),
  ].join("\n")
}
