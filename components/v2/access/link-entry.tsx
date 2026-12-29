"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/v2/primitives/button"
import { Input } from "@/components/v2/primitives/input"

/** Aceita a URL inteira (`…/g/<token>`) ou só o token. */
function extractToken(text: string): string | null {
  const value = text.trim()
  const token = /\/g\/([^/?#\s]+)/.exec(value)?.[1] ?? value
  return /^[\w-]{8,}$/.test(token) ? token : null
}

/**
 * Entrada por link colado: dentro do app instalado, tocar no link pessoal abre o
 * navegador, não o app.
 */
export function LinkEntry() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [text, setText] = React.useState("")
  const [invalid, setInvalid] = React.useState(false)

  if (!open) {
    return (
      <Button variant="ghost" className="text-muted-foreground" onClick={() => setOpen(true)}>
        Não tem PIN? Entrar com link pessoal
      </Button>
    )
  }

  return (
    <form
      className="w-full space-y-2"
      onSubmit={(e) => {
        e.preventDefault()
        const token = extractToken(text)
        if (token) router.push(`/g/${token}`)
        else setInvalid(true)
      }}
    >
      <div className="flex gap-2">
        <Input
          autoFocus
          aria-label="Link pessoal"
          aria-invalid={invalid}
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="Cole seu link pessoal"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setInvalid(false)
          }}
        />
        <Button type="submit" className="max-md:h-11" disabled={!text.trim()}>
          Entrar
        </Button>
      </div>
      {invalid && (
        <p className="text-xs text-destructive">Esse link não é válido. Copie o link inteiro.</p>
      )}
    </form>
  )
}
