import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from 'ai'
import { NextResponse } from 'next/server'
import { ANSELMO_SYSTEM_PROMPT } from '@/lib/anselmo-prompt'
import { buildSimulatedReply } from '@/lib/demo-reply'
import { getNebiusModel, getNebiusModelId, getNebiusStatus } from '@/lib/nebius'
import { computeTokensPerSec, type NebiusTelemetry } from '@/lib/nebius-open/nebius'
import { resolveChatAccess } from '@/lib/payments'

const MAX_MESSAGES = 60

const NEBIUS_ERROR =
  'No se pudo conectar con el modelo de Nebius. Revisá NEBIUS_API_KEY, NEBIUS_MODEL_ID y NEBIUS_BASE_URL.'

/** Metadata que viaja con cada mensaje del chat hacia el cliente. */
export type AnselmoMessageMetadata = {
  /** Solo presente en respuestas reales de Nebius. */
  nebius?: NebiusTelemetry
  mode?: 'nebius' | 'simulated'
}

export type AnselmoUIMessage = UIMessage<AnselmoMessageMetadata>

type ChatRequestBody = {
  messages?: UIMessage[]
  sessionId?: unknown
}

function simulatedReplyResponse(messages: UIMessage[], prefix?: string): Response {
  const reply = [prefix, buildSimulatedReply(messages)].filter(Boolean).join('\n\n')
  const stream = createUIMessageStream<AnselmoUIMessage>({
    execute: ({ writer }) => {
      const id = 'simulated-reply'
      writer.write({ type: 'start', messageMetadata: { mode: 'simulated' } })
      writer.write({ type: 'text-start', id })
      writer.write({ type: 'text-delta', id, delta: reply })
      writer.write({ type: 'text-end', id })
      writer.write({ type: 'finish', messageMetadata: { mode: 'simulated' } })
    },
  })
  return createUIMessageStreamResponse({ stream, headers: { 'X-Anselmo-Mode': 'simulated' } })
}

export async function POST(request: Request) {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  const access = await resolveChatAccess(body.sessionId)
  if (!access.allowed) {
    return NextResponse.json({ error: 'Pago no verificado' }, { status: 402 })
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }
  const messages = body.messages

  const status = getNebiusStatus()
  if (status.mode === 'demo') {
    // Sin NEBIUS_API_KEY: respuesta de demo rotulada como simulada, sin telemetría.
    return simulatedReplyResponse(messages)
  }
  if (status.mode === 'missing-model') {
    return simulatedReplyResponse(
      messages,
      '[Falta NEBIUS_MODEL_ID: configurá el id de un modelo activo de Nebius Token Factory. No se llamó a Nebius.]',
    )
  }

  const model = getNebiusModel()!

  // Si Nebius falla, el chat muestra un aviso claro en vez de cortarse.
  const stream = createUIMessageStream<AnselmoUIMessage>({
    execute: async ({ writer }) => {
      const startedAt = performance.now()
      let firstTokenAt: number | null = null
      let responseModel: string | undefined
      let completionTokens: number | null = null
      let failed = false

      const buildTelemetry = (): NebiusTelemetry => {
        const finishedAt = performance.now()
        const latencyMs = Math.max(1, Math.round(finishedAt - startedAt))
        const generationMs = firstTokenAt !== null ? finishedAt - firstTokenAt : finishedAt - startedAt
        return {
          provider: 'nebius-token-factory',
          model: responseModel || getNebiusModelId(),
          latencyMs,
          completionTokens,
          tokensPerSec: computeTokensPerSec(completionTokens, generationMs),
          ttftMs: firstTokenAt !== null ? Math.max(0, Math.round(firstTokenAt - startedAt)) : null,
        }
      }

      const result = streamText({
        model,
        system: ANSELMO_SYSTEM_PROMPT,
        messages: await convertToModelMessages(messages),
        onChunk: ({ chunk }) => {
          if (firstTokenAt === null && chunk.type === 'text-delta' && chunk.text.length > 0) {
            firstTokenAt = performance.now()
          }
        },
        onError: ({ error }) => {
          failed = true
          console.error(
            '[anselmo] Error de Nebius con el modelo',
            getNebiusModelId(),
            error instanceof Error ? error.name : '',
          )
        },
      })

      writer.merge(
        result.toUIMessageStream<AnselmoUIMessage>({
          onError: () => NEBIUS_ERROR,
          messageMetadata: ({ part }) => {
            if (part.type === 'finish-step') {
              if (part.response.modelId) responseModel = part.response.modelId
              if (typeof part.usage.outputTokens === 'number') completionTokens = part.usage.outputTokens
              return undefined
            }
            if (part.type === 'finish') {
              if (failed) return { mode: 'nebius' }
              if (typeof part.totalUsage.outputTokens === 'number') completionTokens = part.totalUsage.outputTokens
              return { mode: 'nebius', nebius: buildTelemetry() }
            }
            return undefined
          },
        }),
      )
    },
    onError: () => NEBIUS_ERROR,
  })

  return createUIMessageStreamResponse({
    stream,
    headers: { 'X-Anselmo-Mode': 'nebius' },
  })
}
