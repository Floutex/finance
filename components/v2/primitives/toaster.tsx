"use client"

import { Toaster as SonnerToaster, toast } from "sonner"

import { useIsDesktop } from "@/hooks/use-media-query"

export function Toaster() {
  const isDesktop = useIsDesktop()
  return (
    <SonnerToaster
      theme="dark"
      // No celular o rodapé é da barra de navegação e do teclado.
      position={isDesktop ? "bottom-right" : "top-center"}
      mobileOffset={{ top: "calc(var(--safe-t) + 0.75rem)" }}
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "group toast border-border bg-popover text-popover-foreground shadow-lg",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
        },
      }}
    />
  )
}

export { toast }
