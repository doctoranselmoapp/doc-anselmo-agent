import { NebiusModelBadge } from '@/components/NebiusModelBadge'
import { formatModelBadgeText, type ModelTelemetry } from '@/lib/llm/telemetry'

/** Badge con el proveedor, modelo, latencia y tok/s reales de cada respuesta. */
export function ModelBadge({ telemetry, className }: { telemetry: ModelTelemetry | null | undefined; className?: string }) {
  if (!telemetry) return null
  if (telemetry.provider === 'nebius-token-factory') return <NebiusModelBadge telemetry={telemetry} className={className} />
  return (
    <span
      data-model-badge={telemetry.provider}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: '999px',
        border: '1px solid #d0d5dd',
        backgroundColor: '#f8fafc',
        color: '#111318',
        fontSize: '1rem',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      }}
    >
      {formatModelBadgeText(telemetry)}
    </span>
  )
}
