import { CalendarHeart, X } from "lucide-react"

/** Avisa que o lançamento vai para o evento ativo e deixa tirá-lo desta vez. */
export function ActiveEventChip({
  name,
  onRemove,
}: {
  name: string
  onRemove: () => void
}) {
  return (
    <div className="flex items-center gap-2 self-start rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground max-w-full">
      <CalendarHeart className="size-3.5 shrink-0" />
      <span className="truncate">
        Evento: <span className="text-foreground">{name}</span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Lançar fora do evento"
        className="-mr-1 grid size-6 shrink-0 place-items-center rounded hover:bg-accent hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}
