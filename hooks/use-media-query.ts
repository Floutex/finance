"use client"

import { useCallback, useSyncExternalStore } from "react"

/**
 * SSR-safe media query hook. `false` no servidor e na hidratação; componentes
 * montados depois já nascem com o valor certo, sem piscar.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    [query]
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

/** Mirrors Tailwind's `md` breakpoint. */
export function useIsDesktop(): boolean {
  return useMediaQuery("(min-width: 768px)")
}

/** Para handlers: o aparelho abre teclado virtual ao focar um campo? */
export const isTouchDevice = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches
