"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

export type QuickAction = "create" | "quick" | "receipt"

const EVENT = "zera:quick-action"
const PARAM = "acao"
const PAGES_WITH_ACTIONS = ["/dashboard", "/dashboard/transactions"]

export function emitQuickAction(action: QuickAction) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: action }))
}

/** Dispara a ação na página atual ou abre o dashboard já com ela. */
export function useQuickActionLauncher() {
  const pathname = usePathname() ?? ""
  const router = useRouter()
  return (action: QuickAction) => {
    if (PAGES_WITH_ACTIONS.includes(pathname)) emitQuickAction(action)
    else router.push(`/dashboard?${PARAM}=${action}`)
  }
}

/** Atende a ação vinda da barra inferior ou do `?acao=` (atalhos do ícone). */
export function useQuickAction(action: QuickAction, run: () => void) {
  const latest = React.useRef(run)
  React.useEffect(() => {
    latest.current = run
  })

  React.useEffect(() => {
    const onEvent = (e: Event) => {
      if ((e as CustomEvent<QuickAction>).detail === action) latest.current()
    }
    window.addEventListener(EVENT, onEvent)

    const url = new URL(window.location.href)
    if (url.searchParams.get(PARAM) === action) {
      url.searchParams.delete(PARAM)
      window.history.replaceState(window.history.state, "", url)
      latest.current()
    }
    return () => window.removeEventListener(EVENT, onEvent)
  }, [action])
}
