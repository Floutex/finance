"use client"

import { useSyncExternalStore } from "react"

type InstallPromptEvent = Event & { prompt: () => Promise<void> }

/** `prompt`: o navegador instala direto. `ios`: só dá pelo menu Compartilhar. */
type InstallMode = "prompt" | "ios" | null

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    notify()
  })
  window.addEventListener("appinstalled", () => {
    deferred = null
    notify()
  })
}

function getMode(): InstallMode {
  const nav = navigator as Navigator & { standalone?: boolean }
  if (nav.standalone || window.matchMedia("(display-mode: standalone)").matches) return null
  if (deferred) return "prompt"
  // iPadOS se identifica como Mac, mas tem toque.
  const isIos =
    /iPhone|iPad|iPod/.test(nav.userAgent) ||
    (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)
  return isIos ? "ios" : null
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, getMode, () => null)
}

export async function promptInstall() {
  const event = deferred
  deferred = null
  notify()
  await event?.prompt()
}
