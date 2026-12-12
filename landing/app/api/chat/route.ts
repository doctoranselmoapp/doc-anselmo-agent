import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
  type UIMessageChunk,
} from 'ai'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { ANSELMO_SYSTEM_PROMPT } from '@/lib/anselmo-prompt'
import { armarContexto, mergeSources, resumirReglas } from '@/lib/consulta'
import { buildSimulatedReply } from '@/lib/demo-reply'
import { getKnowledgeSearcher } from '@/lib/knowledge'
import { sourcesFromHits } from '@/lib/knowledge/search'
import type { KnowledgeSource } from '@/lib/knowledge/types'
import { getModelChain, resolveLlmStatus, type ResolvedModel } from '@/lib/llm/provider'
import { computeTokensPerSec, type ModelTelemetry } from '@/lib/llm/telemetry'
import { resolveChatAccess } from '@/lib/payments'
import { SENSITIVE_INPUT_WARNING, sanitizeChatHistory } from '@/lib/privacy'
import { sanitizePerfil } from '@/lib/profile'
import { evaluarRequisitosGenerales } from '@/lib/rules/engine'

export const maxDuration = 60

const MAX_MESSAGES = 60
/** Historial que se manda al modelo (el free tier de Groq tiene tope de tokens por minuto). */
const HISTORY_FOR_MODEL = 12

const ERROR_GENERAL = 'Perdón, no pude responder ahora. Probá de nuevo en un momento.'
const ERROR_LIMITE = 'Ahora hay muchas consultas y llegamos al límite del servicio de IA gratuito. Esperá un minuto y volvé a enviar tu pregunta.'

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
}

function textOf(message: UIMessage): string {
  return message.parts
    .map(p => (p.type === 'text' ? p.text : ''))
    .join('')
    .trim()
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

  const access = await resolveChatAccess(body.sessionId)
  if (!access.allowed) {
    return NextResponse.json({ error: 'Pago no verificado' }, { status: 402 })
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  const perfil = sanitizePerfil(body.perfil)
  const rawHistory = body.messages
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({ ...m, parts: m.parts.filter(p => p.type === 'text') }))
    .filter(m => m.parts.length > 0)
    .slice(-HISTORY_FOR_MODEL)
  const { messages: history, flaggedSensitive } = sanitizeChatHistory(rawHistory)
  const userTexts = history.filter(m => m.role === 'user').map(textOf)
  const pregunta = userTexts.at(-1) ?? ''
  if (!pregunta) return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })

  const searcher = getKnowledgeSearcher()
  // Recuperación del lado del servidor: funciona aunque el modelo no use herramientas.
  const ctx = armarContexto({ perfil, textosUsuario: userTexts, pregunta, searcher })

  const status = resolveLlmStatus()
  const chain = getModelChain()
  if (status.mode === 'demo' || chain.length === 0) {
    const baseReply = buildSimulatedReply(ctx)
    const reply = flaggedSensitive
      ? `**Aviso de privacidad:** ${SENSITIVE_INPUT_WARNING}\n\n${baseReply}`
      : baseReply
    return simulatedResponse(reply, ctx.fuentes, status.mode === 'demo' ? status.reason : undefined)
  }

  const modelMessages = await convertToModelMessages(history)
  const privacyDirective = flaggedSensitive
    ? `\n\n---\nAVISO DE PRIVACIDAD OBLIGATORIO: La persona compartió un dato sensible (ya redactado). Empezá tu respuesta con: "**Aviso de privacidad:** ${SENSITIVE_INPUT_WARNING}" y después respondé su consulta.`
    : ''
  const system = ANSELMO_SYSTEM_PROMPT + '\n\n---\nCONTEXTO DE ESTA CONSULTA\n' + ctx.texto + privacyDirective

  const usedSources: KnowledgeSource[] = [...ctx.fuentes]
  const tools = {
    buscarConocimiento: tool({
      description: 'Busca en la base de conocimiento previsional argentina (ANSES, regímenes especiales, cajas). Devuelve fragmentos con su fuente.',
      inputSchema: z.object({ consulta: z.string().describe('Qué buscar, en español') }),
      execute: async ({ consulta }) => {
        const hits = searcher.search(consulta, { provincia: ctx.entrada.provincia, aplicaA: ctx.entrada.actividades }, 3)
        for (const s of sourcesFromHits(hits)) if (!usedSources.some(x => x.url === s.url)) usedSources.push(s)
        if (!hits.length) return { resultados: [], nota: 'Sin resultados en la base. No inventes: indicá confirmar en ANSES.' }
        return { resultados: hits.map(h => ({ titulo: h.titulo, seccion: h.seccion, texto: h.text.slice(0, 600), fuentes: h.fuentes })) }
      },
    }),
    evaluarRequisitosGenerales: tool({
      description: 'Motor de reglas determinístico del régimen general (Ley 24.241): edad, aportes, compensación, tareas de cuidado, moratoria vigente y PUAM.',
      inputSchema: z.object({
        sexo: z.enum(['mujer', 'varon', 'x']).optional(),
        edad: z.number().optional(),
        aniosAportes: z.number().optional(),
        hijos: z.number().optional(),
        sigueTrabajando: z.enum(['si', 'no', 'nose']).optional(),
        actividades: z.array(z.string()).optional(),
        provincia: z.string().optional(),
      }),
      execute: async input => {
        const r = evaluarRequisitosGenerales(input)
        for (const s of r.fuentes) if (!usedSources.some(x => x.url === s.url)) usedSources.push(s)
        return { estado: r.estado, resumen: resumirReglas(r), fuentes: r.fuentes }
      },
    }),
  }

  type Attempt = { resolved: ResolvedModel; withTools: boolean }
  const attempts: Attempt[] = [
    { resolved: chain[0], withTools: true },
    { resolved: chain[0], withTools: false },
    ...chain.slice(1).map(resolved => ({ resolved, withTools: false })),
  ]

  const stream = createUIMessageStream<AnselmoUIMessage>({
    execute: async ({ writer }) => {
      let lastError: unknown = null
      for (const attempt of attempts) {
        if (isRateLimit(lastError) && attempt.resolved === attempts[0].resolved) continue // mismo modelo sin cupo: saltar
        const { resolved } = attempt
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

        const result = streamText({
          model: resolved.model,
          system,
          messages: modelMessages,
          maxOutputTokens: 1800,
          // Sin reintentos largos: ante un 429 pasamos enseguida al siguiente intento (otro modelo tiene su propio cupo).
          maxRetries: attempt === attempts[attempts.length - 1] ? 1 : 0,
          temperature: 0.3,
          providerOptions: resolved.providerOptions,
          ...(attempt.withTools ? { tools, stopWhen: stepCountIs(4) } : {}),
          onChunk: ({ chunk }) => {
            if (firstTokenAt === null && (chunk.type === 'text-delta' || chunk.type === 'reasoning-delta')) firstTokenAt = performance.now()
          },
          onError: ({ error }) => {
            streamError = error
          },
        })

        const ui = result.toUIMessageStream<AnselmoUIMessage>({
          sendReasoning: false,
          onError: error => {
            streamError = streamError ?? error
            return isRateLimit(error) ? ERROR_LIMITE : ERROR_GENERAL
          },
          messageMetadata: ({ part }) => {
            if (part.type === 'start') return { mode: 'llm', sources: ctx.fuentes }
            if (part.type === 'finish-step') {
              if (part.response.modelId) responseModel = part.response.modelId
              return undefined
            }
            if (part.type === 'finish') {
              if (typeof part.totalUsage.outputTokens === 'number') completionTokens = part.totalUsage.outputTokens
              return { mode: 'llm', telemetry: buildTelemetry(), sources: mergeSources(usedSources) }
            }
            return undefined
          },
        })

        // Buffer hasta el primer texto: si el intento falla antes, probamos el siguiente sin que el usuario vea el error.
        const reader = ui.getReader()
        const buffered: UIMessageChunk[] = []
        let committed = false
        let failedEarly = false
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          if (!committed) {
            if (value.type === 'error') {
              failedEarly = true
              break
            }
            buffered.push(value)
            if (value.type === 'text-delta' && value.delta) {
              committed = true
              for (const c of buffered) writer.write(c as never)
            }
            continue
          }
          writer.write(value as never)
        }
        if (committed) return
        if (!failedEarly && !streamError) {
          // Terminó sin texto (raro): mandamos lo que haya.
          for (const c of buffered) writer.write(c as never)
          return
        }
        reader.cancel().catch(() => {})
        lastError = streamError
        console.error('[anselmo] Falló el intento', resolved.provider, resolved.modelId, attempt.withTools ? 'con herramientas' : 'sin herramientas', isRateLimit(lastError) ? '(429)' : '')
      }
      writer.write({ type: 'error', errorText: isRateLimit(lastError) ? ERROR_LIMITE : ERROR_GENERAL })
    },
    onError: () => ERROR_GENERAL,
  })

  return createUIMessageStreamResponse({ stream, headers: { 'X-Anselmo-Mode': status.mode } })
}
