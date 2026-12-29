"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, LogOut, Share, Smartphone, SquarePlus, User as UserIcon } from "lucide-react"

import { Button } from "@/components/v2/primitives/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/v2/primitives/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/v2/primitives/dropdown-menu"
import { ParticipantAvatar } from "@/components/v2/finance/participant-avatar"
import { promptInstall, useInstallMode } from "@/lib/install-prompt"
import { clearSession } from "@/lib/session"

type UserMenuProps = {
  user: string
  collapsed?: boolean
}

export function UserMenu({ user, collapsed = false }: UserMenuProps) {
  const router = useRouter()
  const installMode = useInstallMode()
  const [iosHelpOpen, setIosHelpOpen] = React.useState(false)

  const handleLogout = () => {
    clearSession()
    router.replace("/login")
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {collapsed ? (
            <button
              type="button"
              aria-label={`Conta · ${user}`}
              className="flex w-full items-center justify-center rounded-md p-1 transition-colors hover:bg-accent max-md:p-2.5"
            >
              <ParticipantAvatar name={user} size="sm" />
            </button>
          ) : (
            <Button
              variant="ghost"
              className="h-auto w-full justify-start gap-3 px-2 py-2 hover:bg-accent max-md:h-auto"
            >
              <ParticipantAvatar name={user} size="sm" />
              <span className="flex min-w-0 flex-1 flex-col items-start">
                <span className="truncate text-sm font-medium text-foreground">
                  {user}
                </span>
                <span className="text-xs text-muted-foreground">Membro</span>
              </span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="w-60">
          <DropdownMenuLabel>Sessão</DropdownMenuLabel>
          <DropdownMenuItem disabled>
            <UserIcon />
            <span className="truncate">{user}</span>
          </DropdownMenuItem>
          {installMode && (
            <DropdownMenuItem
              onSelect={() => {
                if (installMode === "prompt") promptInstall()
                else setIosHelpOpen(true)
              }}
            >
              <Smartphone />
              Adicionar à tela inicial
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={handleLogout}
            className="text-destructive focus:text-destructive"
          >
            <LogOut />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={iosHelpOpen} onOpenChange={setIosHelpOpen}>
        <DialogContent className="md:max-w-sm">
          <DialogHeader>
            <DialogTitle>Adicionar à tela inicial</DialogTitle>
            <DialogDescription>
              O Zera abre em tela cheia, com ícone próprio.
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <Share className="size-5 shrink-0 text-muted-foreground" />
              <span>
                Toque em <strong>Compartilhar</strong> no navegador. Se não aparecer, ele
                está no menu de três pontos.
              </span>
            </li>
            <li className="flex items-center gap-3">
              <SquarePlus className="size-5 shrink-0 text-muted-foreground" />
              <span>
                Escolha <strong>Adicionar à Tela de Início</strong> e confirme.
              </span>
            </li>
          </ol>
          <p className="text-xs text-muted-foreground">
            Quem entra com PIN digita o PIN mais uma vez ao abrir pelo ícone.
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}
