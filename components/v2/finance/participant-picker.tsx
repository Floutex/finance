"use client"

import { cn } from "@/components/v2/primitives/utils"
import { ParticipantBadge } from "@/components/v2/finance/participant-badge"

type ParticipantPickerProps = {
  participants: { id: string; name: string; color: string }[]
  value: string[]
  onChange: (next: string[]) => void
}

/** Selos clicáveis para escolher vários participantes. */
export function ParticipantPicker({
  participants,
  value,
  onChange,
}: ParticipantPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {participants.map((p) => {
        const selected = value.includes(p.name)
        return (
          <button
            key={p.id}
            type="button"
            onClick={() =>
              onChange(
                selected
                  ? value.filter((name) => name !== p.name)
                  : [...value, p.name]
              )
            }
            aria-pressed={selected}
            className={cn(
              "transition-opacity",
              !selected && "opacity-40 hover:opacity-70"
            )}
          >
            <ParticipantBadge
              name={p.name}
              participants={participants}
              hex={p.color}
              className="max-md:h-10 max-md:px-3.5 max-md:text-sm"
            />
          </button>
        )
      })}
    </div>
  )
}
