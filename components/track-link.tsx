'use client'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { track, type Evento } from '@/lib/analytics'

/** Link que registra un evento anónimo al hacer click. */
export function TrackLink({ evento, guia, onClick, ...props }: ComponentProps<typeof Link> & { evento: Evento; guia?: string }) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        track(evento, guia)
        onClick?.(e)
      }}
    />
  )
}
