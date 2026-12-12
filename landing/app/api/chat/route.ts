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
import { getNebiusModel, getNebiusModelId } from '@/lib/nebius'
import { resolveChatAccess } from '@/lib/payments'

const MAX_MESSAGES = 60

type ChatRequestBody = {
  messages?: UIMessage[]
  sessionId?: unknown
}

function simulatedReplyResponse(messages: UIMessage[], prefix?: string): Response {
  const reply = [prefix, buildSimulatedReply(messages)].filter(Boolean).join('\n\n')
  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      const id = 'simulated-reply'
      writer.write({ type: 'start' })
      writer.write({ type: 'text-start', id })
      writer.write({ type: 'text-delta', id, delta: reply })
      writer.write({ type: 'text-end', id })
      writer.write({ type: 'finish' })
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

  const model = getNebiusModel()
  if (!model) {
    // Sin NEBIUS_API_KEY: respuesta de demo rotulada como simulada.
    return simulatedReplyResponse(messages)
  }

  // Si Nebius falla, el chat muestra un aviso claro en vez de cortarse.
  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const result = streamText({
        model,
        system: ANSELMO_SYSTEM_PROMPT,
        messages: await convertToModelMessages(messages),
        onError: ({ error }) => {
          console.error('[anselmo] Error de Nebius con el modelo', getNebiusModelId(), error instanceof Error ? error.name : '')
        },
      })
      writer.merge(
        result.toUIMessageStream({
          onError: () => 'No se pudo conectar con el modelo de Nebius. Revisá NEBIUS_API_KEY, NEBIUS_MODEL y NEBIUS_BASE_URL.',
        }),
      )
    },
    onError: () => 'No se pudo conectar con el modelo de Nebius. Revisá NEBIUS_API_KEY, NEBIUS_MODEL y NEBIUS_BASE_URL.',
  })

  return createUIMessageStreamResponse({
    stream,
    headers: { 'X-Anselmo-Mode': 'nebius' },
  })
}
