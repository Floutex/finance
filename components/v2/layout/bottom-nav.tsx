"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Plus, Receipt, ScanLine, Sparkles, type LucideIcon } from "lucide-react"

import { cn } from "@/components/v2/primitives/utils"
import { useQuickActionLauncher } from "@/lib/v2/quick-actions"

const itemClass =
  "flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors active:text-foreground"

/** Navegação e ações principais ao alcance do polegar. Só abaixo do `md`. */
export function BottomNav() {
  const launch = useQuickActionLauncher()

  return (
    <nav
      aria-label="Navegação principal"
      className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[--safe-b] backdrop-blur md:hidden"
    >
      <div className="mx-auto grid h-[--bottom-nav] max-w-md grid-cols-5 items-center">
        <NavLink href="/dashboard" icon={LayoutDashboard} label="Início" />
        <NavLink href="/dashboard/transactions" icon={Receipt} label="Transações" />
        <button
          type="button"
          onClick={() => launch("create")}
          aria-label="Nova transação"
          className="mx-auto grid h-11 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground transition-transform active:scale-95"
        >
          <Plus className="size-6" />
        </button>
        <button type="button" onClick={() => launch("receipt")} className={itemClass}>
          <ScanLine className="size-5" />
          Recibo
        </button>
        <button type="button" onClick={() => launch("quick")} className={itemClass}>
          <Sparkles className="size-5" />
          Com IA
        </button>
      </div>
    </nav>
  )
}

function NavLink({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const active = usePathname() === href
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(itemClass, active && "text-foreground")}
    >
      <Icon className="size-5" />
      {label}
    </Link>
  )
}
