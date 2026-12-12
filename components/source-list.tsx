import { safeHttpHref } from '@/lib/safe-url'
import { referencia } from '@/lib/plan'
import type { KnowledgeSource } from '@/lib/knowledge/types'

export function SourceList({ fuentes }: { fuentes: KnowledgeSource[] }) {
  return (
    <details>
      <summary>Fuentes y vigencia ({fuentes.length})</summary>
      <p className="muted">Las fechas corresponden a las fichas del corpus. No hay comprobación en vivo.</p>
      <ul>
        {fuentes.map((f) => {
          const url = safeHttpHref(f.url)
          return url ? (
            <li key={url}>
              <a target="_blank" rel="noopener noreferrer" href={url}>
                {f.titulo}
              </a>
              <p className="muted">{referencia(f)}</p>
              {f.notas_vigencia && <p className="muted">{f.notas_vigencia}</p>}
            </li>
          ) : null
        })}
      </ul>
    </details>
  )
}
