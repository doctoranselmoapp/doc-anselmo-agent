import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from 'ai'
import { NextResponse } from 'next/server'
import { ANSELMO_SYSTEM_PROMPT, CONTROL_RESPUESTA, contactoSinRespaldo, turnPromptAddendum } from '@/lib/anselmo-prompt'
import { isAllowedStateChangingRequest, logChatGuardRejection, requestOrigin } from '@/lib/api-guard'
import { readBrowserSessionId } from '@/lib/browser-session'
import { validateChatBootstrapToken } from '@/lib/chat-bootstrap'
import { tryAcquireGlobalLlmSlot } from '@/lib/chat-llm-budget'
import { isFollowUpTurn, parseChatMessages, textOfMessage } from '@/lib/chat-messages'
import { checkFreeLlmDailyQuota } from '@/lib/chat-quota'
import { PASE_LLM_POR_DIA } from '@/lib/pagos/config'
import { leerPaseDeRequest } from '@/lib/pagos/pase'
import { checkChatRateLimit, rateLimitKeyFromRequest } from '@/lib/chat-rate-limit'
import { buildAbuseRefusal, isPromptAbuse } from '@/lib/chat-security'
import { respuestaEnContexto, armarContexto } from '@/lib/consulta'
import { proximaPregunta, cuentaBreve, buildSimulatedReply } from '@/lib/demo-reply'
import { getKnowledgeSearcher } from '@/lib/knowledge'
import type { KnowledgeSource } from '@/lib/knowledge/types'
import { ANSELMO_DATOS_VIGENTES_PROMPT } from '@/lib/knowledge/datos-vigentes'
import { getModelChain, isCompactLlmModel, resolveLlmStatus } from '@/lib/llm/provider'
import { computeTokensPerSec, type ModelTelemetry } from '@/lib/llm/telemetry'
import { sanitizePerfil } from '@/lib/profile'
import { etiqueta } from '@/lib/plan'

export const maxDuration = 60

const MAX_MESSAGES = 60
/** Historial que se manda al modelo (el free tier de Groq tiene tope de tokens por minuto). */
const HISTORY_FOR_MODEL = 5

const ERROR_GENERAL = 'Perdón, no pude responder ahora. Probá de nuevo en un momento.'
const ERROR_LIMITE =
  'Ahora hay muchas consultas y llegamos al límite del servicio. Esperá un minuto y volvé a enviar tu pregunta.'

/** Metadata que viaja con cada mensaje del chat hacia el cliente. */
export type AnselmoMessageMetadata = {
  mode?: 'llm' | 'simulated'
  /** Solo en respuestas reales del modelo: proveedor, modelo, latencia y tok/s medidos. */
  telemetry?: ModelTelemetry
  /** Fuentes usadas para la respuesta (título + link). */
  sources?: KnowledgeSource[]
}

export type AnselmoUIMessage = UIMessage<AnselmoMessageMetadata>

type ChatRequestBody = {
  messages?: UIMessage[]
  sessionId?: unknown
  perfil?: unknown
  chatToken?: unknown
}

function textOf(message: UIMessage): string {
  return textOfMessage(message)
}

function streamPlainTextReply(
  reply: string,
  sources: KnowledgeSource[],
  mode: 'simulated' | 'groq' | 'guard' | 'rules',
  extraHeaders?: Record<string, string>,
): Response {
  const stream = createUIMessageStream<AnselmoUIMessage>({
    execute: ({ writer }) => {
      const id = 'plain-reply'
      const metadata: AnselmoMessageMetadata = {
        mode: mode === 'rules' ? undefined : mode === 'guard' || mode === 'groq' ? 'llm' : mode,
        sources,
      }
      writer.write({ type: 'start', messageMetadata: metadata })
      writer.write({ type: 'text-start', id })
      writer.write({ type: 'text-delta', id, delta: reply })
      writer.write({ type: 'text-end', id })
      writer.write({ type: 'finish', messageMetadata: metadata })
    },
  })
  return createUIMessageStreamResponse({
    stream,
    headers: { 'X-Anselmo-Mode': mode === 'guard' ? 'groq' : mode, ...extraHeaders },
  })
}

function simulatedResponse(reply: string, sources: KnowledgeSource[], reason?: string): Response {
  const stream = createUIMessageStream<AnselmoUIMessage>({
    execute: ({ writer }) => {
      const id = 'simulated-reply'
      const metadata: AnselmoMessageMetadata = { mode: 'simulated', sources }
      writer.write({ type: 'start', messageMetadata: metadata })
      writer.write({ type: 'text-start', id })
      writer.write({ type: 'text-delta', id, delta: reply })
      writer.write({ type: 'text-end', id })
      writer.write({ type: 'finish', messageMetadata: metadata })
    },
  })
  return createUIMessageStreamResponse({
    stream,
    headers: { 'X-Anselmo-Mode': 'simulated', ...(reason ? { 'X-Anselmo-Demo-Reason': reason } : {}) },
  })
}

function isRateLimit(error: unknown): boolean {
  const e = error as { statusCode?: number; status?: number; message?: string } | undefined
  return e?.statusCode === 429 || e?.status === 429 || /rate.?limit|429|tokens per minute/i.test(e?.message ?? '')
}

export async function POST(request: Request) {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  if (!isAllowedStateChangingRequest(request, 'POST /api/chat')) {
    logChatGuardRejection(request, 'POST /api/chat', 'blocked before handler')
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  }

  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  const rateKey = rateLimitKeyFromRequest(request)
  const rate = checkChatRateLimit(rateKey)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: ERROR_LIMITE },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
    )
  }

  const siteOrigin = requestOrigin(request)
  const browserSessionId = readBrowserSessionId(request)
  if (
    process.env.NODE_ENV === 'production' &&
    (!browserSessionId || !validateChatBootstrapToken(body.chatToken, siteOrigin, browserSessionId))
  ) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 403 })
  }

  const parsed = parseChatMessages(body.messages)
  if (!parsed.ok || parsed.messages.length === 0 || parsed.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  if (parsed.messages.at(-1)?.role !== 'user') return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  const perfil = sanitizePerfil(body.perfil)
  const history = parsed.messages.slice(-HISTORY_FOR_MODEL)
  const userTexts = parsed.messages.flatMap((m, i, messages) =>
    m.role === 'user' ? [respuestaEnContexto(textOf(m), messages[i - 1]?.role === 'assistant' ? textOf(messages[i - 1]) : '')] : [],
  )
  const pregunta = userTexts.at(-1) ?? ''
  if (!pregunta) return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })

  const searcher = getKnowledgeSearcher()
  // Recuperación del lado del servidor: funciona aunque el modelo no use herramientas.
  const ctx = armarContexto({ perfil, textosUsuario: userTexts, pregunta, searcher })
  const followUp = isFollowUpTurn(history)

  if (isPromptAbuse(pregunta)) {
    return streamPlainTextReply(etiqueta(perfil) + buildAbuseRefusal(), ctx.fuentes, 'guard', {
      'X-Anselmo-Guard': 'abuse',
    })
  }

  const anterior = history.at(-2)
  if (ctx.respuestaFija) return streamPlainTextReply(etiqueta(perfil) + ctx.respuestaFija, ctx.fuentes, 'rules')
  const siguiente = proximaPregunta(ctx, anterior?.role === 'assistant' ? textOf(anterior) : '')
  const ultimo = history.at(-1)!
  // Solo una cifra interpretada en respuesta a una pregunta concreta evita el pedido.
  if (anterior?.role === 'assistant' && /^\d{1,2}$/.test(textOf(ultimo)) && pregunta !== textOf(ultimo)) {
    const cierre = ctx.aclaracion || siguiente
    if (cierre) return streamPlainTextReply(etiqueta(perfil) + cierre, [], 'guard')
  }
  const status = resolveLlmStatus()
  const chain = getModelChain()
  // Con pase pago (cookie firmada) el cupo diario se cuenta por pago y es más amplio.
  const pase = leerPaseDeRequest(request)
  if (status.mode === 'demo' || chain.length === 0)
    return simulatedResponse(buildSimulatedReply(ctx), ctx.fuentes, status.mode === 'demo' ? status.reason : undefined)
  const dailyQuotaOk = pase
    ? checkFreeLlmDailyQuota('pase:' + pase.paymentId, Date.now(), PASE_LLM_POR_DIA).allowed
    : checkFreeLlmDailyQuota(rateKey).allowed
  const globalLlmOk = !dailyQuotaOk || tryAcquireGlobalLlmSlot()
  if (!dailyQuotaOk || !globalLlmOk) {
    const reason = dailyQuotaOk ? 'capacity' : 'daily_quota'
    const aviso = !dailyQuotaOk
      ? (pase ? 'Llegaste al límite diario de tu pase.' : 'Agotaste tus consultas gratis de hoy. Podés contratar la asesoría para seguir.')
      : ''
    return simulatedResponse([aviso, buildSimulatedReply(ctx)].filter(Boolean).join('\n\n'), ctx.fuentes, reason)
  }

  const modelMessages = history.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: m === ultimo ? textOf(m) : textOf(m).slice(-500),
  }))
  const cuenta = cuentaBreve(ctx)
  const system = [
    ANSELMO_SYSTEM_PROMPT,
    ANSELMO_DATOS_VIGENTES_PROMPT,
    turnPromptAddendum(followUp),
    ctx.aclaracion ? 'Hay una contradicción. Pedí aclararla: ' + ctx.aclaracion
      : 'No hagas una entrevista. Revisá todos los mensajes antes de preguntar. Si ya hay datos, usalos sin volver a pedirlos. Omití teléfonos, correos y enlaces. La aplicación muestra las fuentes.',
    cuenta && 'La aplicación ya muestra esta cuenta. No la repitas: ' + cuenta,
    ctx.texto,
    CONTROL_RESPUESTA,
  ].filter(Boolean).join('\n\n')

  const stream = createUIMessageStream<AnselmoUIMessage>({
    execute: async ({ writer }) => {
      for (const resolved of chain) {
        if (request.signal.aborted) return
        const startedAt = performance.now()
        let firstTokenAt: number | null = null
        let responseModel: string | undefined
        let completionTokens: number | null = null
        let streamError: unknown = null

        const buildTelemetry = (): ModelTelemetry => {
          const finishedAt = performance.now()
          const generationMs = firstTokenAt !== null ? finishedAt - firstTokenAt : finishedAt - startedAt
          return {
            provider: resolved.provider,
            model: responseModel || resolved.modelId,
            latencyMs: Math.max(1, Math.round(finishedAt - startedAt)),
            completionTokens,
            tokensPerSec: computeTokensPerSec(completionTokens, generationMs),
            ttftMs: firstTokenAt !== null ? Math.max(0, Math.round(firstTokenAt - startedAt)) : null,
          } as ModelTelemetry
        }

        let respuesta = ''
        try {
          const compact = resolved.tier === 'compact' || isCompactLlmModel(resolved.modelId)
          const result = streamText({
            model: resolved.model,
            abortSignal: request.signal,
            system: compact
              ? system +
                '\n\nModelo compacto de respaldo: respondé solo con DATOS VIGENTES y el contexto del turno; no uses conocimiento general. Si no está respaldado, decilo.'
              : system,
            messages: modelMessages,
            maxOutputTokens: compact ? 1024 : 2048,
            maxRetries: 0,
            temperature: 0.1,
            providerOptions: resolved.providerOptions,
            onChunk: ({ chunk }) => {
              if (firstTokenAt === null && (chunk.type === 'text-delta' || chunk.type === 'reasoning-delta'))
                firstTokenAt = performance.now()
            },
            onError: ({ error }) => {
              streamError = error
            },
          })

          for await (const delta of result.textStream) respuesta += delta
          if (!streamError && respuesta.trim()) {
            if (await result.finishReason !== 'stop') respuesta = ''
            responseModel = (await result.response).modelId
            completionTokens = (await result.usage).outputTokens ?? null
          }
        } catch (error) {
          streamError ??= error
        }
        const limited = isRateLimit(streamError)
        respuesta = respuesta.trim().replace(/avísame/gi, m => m.replace('í', 'i').replace('Í', 'I'))
        const real = !streamError && !contactoSinRespaldo(respuesta, ctx.texto + '\n' + ANSELMO_DATOS_VIGENTES_PROMPT) && /[\p{L}\p{N}]/u.test(respuesta)
        const attempt = {
          provider: resolved.provider,
          model: responseModel || resolved.modelId,
          tier: resolved.tier,
          elapsedMs: Math.round(performance.now() - startedAt),
          outcome: request.signal.aborted ? 'aborted' : limited ? '429' : streamError ? 'error' : real ? 'ok' : 'invalid',
        }
        if (real) console.info('[chat]', attempt)
        else console.error('[chat]', attempt)
        if (request.signal.aborted) return
        if (!real && resolved !== chain.at(-1)) continue
        if (limited) {
          writer.write({ type: 'error', errorText: ERROR_LIMITE })
          return
        }

        const metadata: AnselmoMessageMetadata = {
          mode: real ? 'llm' : 'simulated',
          sources: ctx.fuentes,
          ...(real ? { telemetry: buildTelemetry() } : {}),
        }
        const delta = real
          ? etiqueta(perfil) + [cuenta, respuesta.trim()].filter(Boolean).join('\n\n')
          : etiqueta(perfil) + [cuenta, ctx.aclaracion || 'No pude confirmar ese punto. Consultá en ANSES o en tu caja cómo se aplica a tu caso.'].filter(Boolean).join('\n\n')
        const id = 'reply'
        writer.write({ type: 'start', messageMetadata: metadata })
        writer.write({ type: 'text-start', id })
        writer.write({ type: 'text-delta', id, delta })
        writer.write({ type: 'text-end', id })
        writer.write({ type: 'finish', messageMetadata: metadata })
        return
      }
    },
    onError: () => ERROR_GENERAL,
  })

  return createUIMessageStreamResponse({ stream, headers: { 'X-Anselmo-Mode': status.mode } })
}
