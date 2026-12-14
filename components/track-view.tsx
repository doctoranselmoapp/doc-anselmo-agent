'use client'
import { useEffect } from 'react'
import { track, type Evento } from '@/lib/analytics'

/** Registra una vista anónima al montarse. No renderiza nada. */
export function TrackView({ evento, guia }: { evento: Evento; guia?: string }) {
  useEffect(() => {
    track(evento, guia)
  }, [evento, guia])
  return null
}
