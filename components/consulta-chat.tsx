'use client'

import Image from 'next/image'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import Markdown, { type Components } from 'react-markdown'
import type { AnselmoUIMessage } from '@/app/api/chat/route'
import { ModelBadge } from '@/components/ModelBadge'
import { loadPerfil } from '@/components/profile-form'
import { Button } from '@/components/ui/button'
import { SESSION_STORAGE_KEY, actividadLabel, sexoLabel, type Perfil } from '@/lib/profile'
import { safeHttpHref } from '@/lib/safe-url'

type Props = {
  simulated: boolean
  modelLabel: string
  requiresPayment: boolean
}

function textOf(message: AnselmoUIMessage): string {
  return message.parts.map(p => (p.type === 'text' ? p.text : '')).join('')
}

export function buildGreeting(perfil: Perfil): string {
  const datos: string[] = []
  if (perfil.edad !== undefined) datos.push(perfil.edad + ' años')
  const sexo = sexoLabel(perfil.sexo)
  if (sexo) datos.push(sexo)
  if (perfil.actividades?.length) datos.push(perfil.actividades.map(a => actividadLabel(a).toLowerCase()).join(', '))
  if (perfil.provincia) datos.push('en ' + perfil.provincia)
  if (perfil.aniosAportes !== undefined) datos.push('unos ' + perfil.aniosAportes + ' años de aportes')
  const intro = 'Hola, soy Anselmo, una inteligencia artificial especialista en jubilaciones.'
  if (!datos.length) {
    return intro + ' Contame tu edad, el sexo que figura en tu DNI, cuántos años de aportes tenés y de qué trabajaste, y te armo un plan.'
  }
  return (
    intro +
    ' Ya tengo tus datos: ' +
    datos.join(' · ') +
    '. Con eso te puedo decir qué opciones tenés y armarte un plan de acción. ¿Por dónde empezamos? Podés tocar una pregunta de abajo o escribir la tuya.'
  )
}

function starterQuestions(perfil: Perfil): string[] {
  const qs = ['¿Ya me puedo jubilar? Armame el plan de acción.', '¿Qué papeles tengo que juntar y adónde voy?']
  const acts = perfil.actividades ?? []
  if (acts.includes('docente')) qs.push('¿Cómo es la jubilación docente y me conviene?')
  if (acts.some(a => a.startsWith('profesional_'))) qs.push('¿Cómo funciona mi caja de profesionales con ANSES?')
  if (acts.some(a => a.startsWith('empleado_publico'))) qs.push('Aporté a una caja provincial y a ANSES, ¿dónde me jubilo?')
  if (perfil.sexo === 'mujer' && (perfil.hijos ?? 0) > 0) qs.push('¿Cuántos años me suman mis hijos por tareas de cuidado?')
  if ((perfil.edad ?? 0) >= 60) qs.push('¿Me corresponde la PUAM?')
  qs.push('Me faltan años de aportes, ¿qué puedo hacer?')
  return Array.from(new Set(qs)).slice(0, 5)
}

const mdComponents: Components = {
  p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1.5 pl-6">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  h1: ({ children }) => <h3 className="mt-4 mb-1 text-xl font-semibold">{children}</h3>,
  h2: ({ children }) => <h3 className="mt-4 mb-1 text-xl font-semibold">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-3 mb-1 text-lg font-semibold">{children}</h4>,
  a: ({ children, href }) => {
    const safe = safeHttpHref(href)
    if (!safe) return <span className="break-words">{children}</span>
    return (
      <a href={safe} target="_blank" rel="noopener noreferrer" className="break-words text-[#1d5b94] underline underline-offset-2">
        {children}
      </a>
    )
  },
  table: ({ children }) => (
    <div className="my-2 overflow-x-auto">
      <table className="w-full border-collapse text-base">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-border px-2 py-1 text-left font-semibold">{children}</th>,
  td: ({ children }) => <td className="border border-border px-2 py-1 align-top">{children}</td>,
}

export function ConsultaChat({ simulated, modelLabel, requiresPayment }: Props) {
  const [perfil, setPerfil] = useState<Perfil>({})
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [draft, setDraft] = useState('')
  const [chatToken, setChatToken] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const chatTokenRef = useRef<string | null>(null)
  const perfilRef = useRef<Perfil>({})
  const sessionIdRef = useRef<string | null>(null)

  async function refreshBootstrap() {
    await fetch('/api/chat/session', { credentials: 'same-origin' }).catch(() => null)
    const res = await fetch('/api/chat/bootstrap', { credentials: 'same-origin' })
    if (!res.ok) return
    const data = (await res.json()) as { token?: unknown }
    if (typeof data?.token === 'string') {
      chatTokenRef.current = data.token
      setChatToken(data.token)
    }
  }

  useEffect(() => {
    const p = loadPerfil()
    setPerfil(p)
    perfilRef.current = p
    const sid = sessionStorage.getItem(SESSION_STORAGE_KEY)
    setSessionId(sid)
    sessionIdRef.current = sid
    setReady(true)
    void refreshBootstrap()
  }, [])

  useEffect(() => {
    perfilRef.current = perfil
  }, [perfil])

  useEffect(() => {
    sessionIdRef.current = sessionId
  }, [sessionId])

  const transport = useMemo(
    () =>
      new DefaultChatTransport<AnselmoUIMessage>({
        api: '/api/chat',
        prepareSendMessagesRequest: ({ messages, body, ...rest }) => ({
          ...rest,
          body: {
            ...(typeof body === 'object' && body !== null ? body : {}),
            messages,
            perfil: perfilRef.current,
            sessionId: sessionIdRef.current,
            chatToken: chatTokenRef.current,
          },
        }),
      }),
    [],
  )
  const { messages, sendMessage, status, error, setMessages, regenerate, stop } = useChat<AnselmoUIMessage>({ transport })
  const isBusy = status === 'submitted' || status === 'streaming'
  const hasPerfil = perfil.edad !== undefined && perfil.sexo !== undefined

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages, status])

  async function send(text: string) {
    const clean = text.trim()
    if (!clean || isBusy) return
    if (!chatTokenRef.current) await refreshBootstrap()
    setDraft('')
    sendMessage({ text: clean })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send(draft)
  }

  async function copy(message: AnselmoUIMessage) {
    const sources = message.metadata?.sources ?? []
    const text = textOf(message) + (sources.length ? '\n\nFuentes:\n' + sources.map(s => '- ' + s.titulo + ': ' + s.url).join('\n') : '')
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(message.id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      setCopiedId(null)
    }
  }

  function printOne(id: string) {
    document.querySelectorAll('[data-print-target]').forEach(el => el.removeAttribute('data-print-target'))
    document.getElementById('msg-' + id)?.setAttribute('data-print-target', 'true')
    document.body.classList.add('printing-one')
    window.print()
    setTimeout(() => document.body.classList.remove('printing-one'), 500)
  }

  if (requiresPayment && ready && !sessionId) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card p-8 text-lg">
        <p>Para usar el chat primero tenés que contratar el acceso.</p>
        <Button className="mt-6 h-14 w-full text-lg" nativeButton={false} render={<a href="/contratar" />}>
          Ir a contratar
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Image src="/images/dr-anselmo.png" alt="" width={48} height={48} className="size-12 rounded-full object-cover object-top" />
          <div>
            <h1 className="text-2xl font-semibold">Tu consulta con Anselmo</h1>
            <p className="text-sm text-muted-foreground">{simulated ? 'Modo demo: respuestas simuladas, sin modelo de IA' : 'IA conectada · ' + modelLabel}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-12 px-4 text-base"
            onClick={() => {
              stop()
              setMessages([])
              setDraft('')
            }}
          >
            Nueva consulta
          </Button>
          <Button variant="outline" className="h-12 px-4 text-base" nativeButton={false} render={<a href="/contratar/perfil" />}>
            Editar mis datos
          </Button>
        </div>
      </div>

      {ready && !hasPerfil ? (
        <p className="rounded-2xl border border-gold/60 bg-gold/10 px-4 py-3 text-lg print:hidden">
          Todavía no cargaste tus datos.{' '}
          <a href="/contratar/perfil" className="font-medium underline">
            Completalos acá
          </a>{' '}
          o contáselos a Anselmo en el chat.
        </p>
      ) : null}

      <div role="log" aria-live="polite" className="flex flex-col gap-5 rounded-3xl border border-border bg-muted/60 p-4 md:p-6">
        <AssistantBubble>
          <p className="leading-relaxed">{ready ? buildGreeting(perfil) : ' '}</p>
        </AssistantBubble>

        {messages.map(message =>
          message.role === 'user' ? (
            <div key={message.id} className="flex justify-end print-hide-unless-target" id={'msg-' + message.id}>
              <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-foreground px-4 py-3 text-lg leading-relaxed whitespace-pre-line text-background">
                {textOf(message)}
              </p>
            </div>
          ) : (
            <div key={message.id} id={'msg-' + message.id} className="flex flex-col gap-2 print-hide-unless-target">
              <AssistantBubble>
                {message.metadata?.mode === 'simulated' ? (
                  <p className="mb-2 inline-block rounded-full bg-gold/20 px-3 py-1 text-sm font-medium">Respuesta simulada (modo demo)</p>
                ) : null}
                <div className="text-lg">
                  <Markdown components={mdComponents}>{textOf(message)}</Markdown>
                </div>
                {message.metadata?.sources?.length ? (
                  <div className="mt-3 border-t border-border pt-2">
                    <p className="text-sm font-medium text-muted-foreground">Fuentes</p>
                    <ul className="mt-1 flex flex-col gap-1">
                      {message.metadata.sources.map(s => {
                        const href = safeHttpHref(s.url)
                        if (!href) return null
                        return (
                          <li key={href + s.titulo}>
                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm break-words text-[#1d5b94] underline underline-offset-2">
                              {s.titulo}
                            </a>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}
              </AssistantBubble>
              <div className="ml-14 flex flex-wrap items-center gap-2 print:hidden">
                {message.metadata?.telemetry && message.metadata.mode === 'llm' ? (
                  <ModelBadge telemetry={message.metadata.telemetry} className="max-w-full break-all" />
                ) : null}
                {!isBusy || message.id !== messages.at(-1)?.id ? (
                  <>
                    <Button variant="ghost" size="sm" className="h-9 text-sm" onClick={() => copy(message)}>
                      {copiedId === message.id ? 'Copiado' : 'Copiar'}
                    </Button>
                    <Button variant="ghost" size="sm" className="h-9 text-sm" onClick={() => printOne(message.id)}>
                      Imprimir
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          ),
        )}

        {status === 'submitted' ? (
          <AssistantBubble>
            <p className="text-lg text-muted-foreground">Anselmo está pensando tu respuesta…</p>
          </AssistantBubble>
        ) : null}

        {error ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-lg text-destructive print:hidden">
            <p>{error.message && error.message !== 'An error occurred.' ? error.message : 'No pude responder. Probá de nuevo.'}</p>
            <Button variant="outline" className="h-11 text-base" onClick={() => regenerate()}>
              Reintentar
            </Button>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {messages.length === 0 && ready ? (
        <div className="flex flex-col gap-2 print:hidden">
          <p className="text-base font-medium text-muted-foreground">Preguntas para empezar</p>
          <div className="flex flex-wrap gap-2">
            {starterQuestions(perfil).map(q => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                className="min-h-12 rounded-2xl border-2 border-foreground/20 bg-card px-4 py-2 text-left text-lg hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {!simulated && hasPerfil ? (
        <p className="px-2 text-sm text-muted-foreground print:hidden">
          Al enviar, tus mensajes y los datos de tu caso se procesan en este sitio y, si la IA está activa, también en el proveedor
          del modelo (por ejemplo Groq) para generar la respuesta.
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="sticky bottom-2 flex items-end gap-2 rounded-3xl border border-border bg-card p-2 shadow-md print:hidden">
        <label htmlFor="pregunta" className="sr-only">
          Escribí tu pregunta para Anselmo
        </label>
        <textarea
          id="pregunta"
          value={draft}
          rows={2}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(draft)
            }
          }}
          placeholder="Escribí tu pregunta. Ej.: tengo 61 años y 27 de aportes, ¿qué hago?"
          className="min-h-14 flex-1 resize-none rounded-2xl bg-transparent px-3 py-3 text-lg outline-none"
        />
        <Button type="submit" disabled={isBusy || !draft.trim()} className="h-14 px-6 text-lg">
          Enviar
        </Button>
      </form>
      <p className="px-2 text-sm text-muted-foreground print:block">
        Anselmo es una inteligencia artificial: orienta y arma tu plan, pero no hace trámites ni reemplaza a ANSES, a tu
        caja ni a un abogado previsionalista.
      </p>
    </div>
  )
}

function AssistantBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="relative mt-1 size-11 shrink-0 overflow-hidden rounded-full bg-secondary print:hidden">
        <Image src="/images/dr-anselmo.png" alt="" fill sizes="44px" className="object-cover object-top" />
      </span>
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-card px-4 py-3 text-foreground shadow-sm md:px-5">{children}</div>
    </div>
  )
}
