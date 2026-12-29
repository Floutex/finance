"use client"

import {
  CalendarCheck,
  CalendarX,
  Flag,
  GitMerge,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
} from "lucide-react"

import { Button } from "@/components/v2/primitives/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/v2/primitives/dropdown-menu"

type EventRowMenuProps = {
  active: boolean
  closed: boolean
  canDelete: boolean
  onToggleActive: () => void
  onParticipants: () => void
  onSummary: () => void
  onRename: () => void
  onMerge: () => void
  onDelete: () => void
}

export function EventRowMenu({
  active,
  closed,
  canDelete,
  onToggleActive,
  onParticipants,
  onSummary,
  onRename,
  onMerge,
  onDelete,
}: EventRowMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="size-8 text-muted-foreground max-md:size-11"
          aria-label="Ações do evento"
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {!closed && (
          <DropdownMenuItem onSelect={onToggleActive}>
            {active ? <CalendarX /> : <CalendarCheck />}
            {active ? "Desativar" : "Ativar"}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onSummary}>
          <Flag />
          {closed ? "Resumo" : "Encerrar e resumir"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onParticipants}>
          <Users />
          Participantes
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onRename}>
          <Pencil />
          Renomear
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onMerge}>
          <GitMerge />
          Mesclar
        </DropdownMenuItem>
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onDelete}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 />
              Excluir
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
