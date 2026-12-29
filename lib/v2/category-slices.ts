export type CategoryTotal = {
  category: string
  total: number
  /** Drill-down only: the transaction's date (yyyy-MM-dd)… */
  date?: string
  /** …and who paid it. Both render as a minimal meta line on the row. */
  who?: string
}

const MONTHS_PT = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
]

/** "2026-06-14" → "14 jun". Parsed by parts to dodge timezone drift. */
function formatShortDate(iso?: string): string | null {
  if (!iso) return null
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return null
  return `${d} ${MONTHS_PT[m - 1]}`
}

/** Joins date + payer into one muted line: "14 jun · Maria". */
export function rowMeta(row: CategoryTotal): string | null {
  const parts = [formatShortDate(row.date), row.who?.trim() || null].filter(Boolean)
  return parts.length ? parts.join(" · ") : null
}

const isOthers = (c: string) => ["outros", "outro", "outras"].includes(c.trim().toLowerCase())

/**
 * Coalesce duplicates and case-variants of "Outros" so the user's literal
 * "Outros" category never collides with the synthetic bucket we add when there
 * are more slices than `maxSlices`.
 */
export function buildCategorySlices(
  source: CategoryTotal[],
  maxSlices: number
): { slices: CategoryTotal[]; total: number } {
  const merged = new Map<string, { total: number; row: CategoryTotal }>()
  let existingOthers = 0
  for (const item of source) {
    if (isOthers(item.category)) {
      existingOthers += item.total
      continue
    }
    const prev = merged.get(item.category)
    if (prev) prev.total += item.total
    else merged.set(item.category, { total: item.total, row: item })
  }
  const sorted = Array.from(merged.values())
    .map((x) => ({ ...x.row, total: x.total }))
    .sort((a, b) => b.total - a.total)

  let slices: CategoryTotal[]
  if (sorted.length <= maxSlices - (existingOthers > 0 ? 1 : 0)) {
    slices = sorted
    if (existingOthers > 0) slices.push({ category: "Outros", total: existingOthers })
  } else {
    const rest = sorted.slice(maxSlices - 1)
    const restTotal = rest.reduce((s, x) => s + x.total, 0) + existingOthers
    slices = [...sorted.slice(0, maxSlices - 1), { category: "Outros", total: restTotal }]
  }
  return { slices, total: slices.reduce((s, x) => s + x.total, 0) }
}
