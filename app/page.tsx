"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { readSession } from "@/lib/session"

export default function Index() {
  const router = useRouter()

  useEffect(() => {
    // `k` é o link pessoal gravado no ícone da tela inicial (ver ManifestLink).
    const token = new URLSearchParams(window.location.search).get("k")
    if (readSession()) router.replace("/dashboard")
    else router.replace(token ? `/g/${encodeURIComponent(token)}` : "/login")
  }, [router])

  return null
}
