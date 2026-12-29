"use client"

import { useEffect, useMemo, useState } from "react"
import { getEvents } from "@/lib/supabase"
import type { EventRow } from "@/lib/v2/events"

/** Busca de novo quando `refreshKey` muda. */
export function useEvents(refreshKey?: unknown) {
  const [events, setEvents] = useState<EventRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    getEvents().then(({ data }) => {
      if (cancelled) return
      if (data) setEvents(data)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  const openEvents = useMemo(() => events.filter((e) => !e.closed_at), [events])

  return { events, openEvents, loading }
}
