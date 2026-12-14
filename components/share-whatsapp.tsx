'use client'
import { Share2 } from 'lucide-react'
import { track } from '@/lib/analytics'
import { whatsappUrl } from '@/lib/seo/site'

/**
 * Compartir por WhatsApp. El mensaje es genérico: no incluye ningún dato del caso ni del resultado.
 * `origen` solo identifica desde dónde se compartió (campaña utm).
 */
export function ShareWhatsApp({ origen, className = 'btn outline' }: { origen: string; className?: string }) {
  return (
    <a
      className={className}
      href={whatsappUrl(origen)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track('compartir_whatsapp', origen)}
    >
      <Share2 />
      Compartir por WhatsApp
    </a>
  )
}
