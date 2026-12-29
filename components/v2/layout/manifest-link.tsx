"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import { readSession } from "@/lib/session"

/**
 * No iOS o app instalado não enxerga o localStorage do Safari. Quem entra por
 * link pessoal não tem PIN, então o link vai junto no `start_url` do manifest.
 */
export function ManifestLink() {
  const pathname = usePathname()
  const [token, setToken] = React.useState<string>()

  React.useEffect(() => {
    setToken(readSession()?.token)
  }, [pathname])

  return (
    <link
      rel="manifest"
      href={token ? `/api/manifest?t=${encodeURIComponent(token)}` : "/api/manifest"}
    />
  )
}
