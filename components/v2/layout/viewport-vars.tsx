"use client"

import * as React from "react"

const KEYBOARD_MIN_PX = 80

/**
 * Publica a área realmente visível em CSS vars. O iOS desenha o teclado por
 * cima da página sem encolher `100dvh`, então folhas presas embaixo ficariam
 * escondidas. No Android `interactiveWidget: resizes-content` já resolve e
 * --kb fica em 0.
 */
export function ViewportVars() {
  React.useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const { style } = document.documentElement
    const update = () => {
      // Pinça de zoom também encolhe o visualViewport; não é teclado.
      if (vv.scale > 1.01) return
      const covered = Math.round(window.innerHeight - vv.height - vv.offsetTop)
      const keyboardOpen = covered > KEYBOARD_MIN_PX
      style.setProperty("--vvh", `${Math.round(vv.height)}px`)
      style.setProperty("--kb", keyboardOpen ? `${covered}px` : "0px")
      if (keyboardOpen) style.setProperty("--safe-b", "0px")
      else style.removeProperty("--safe-b")
    }
    update()
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [])

  return null
}
