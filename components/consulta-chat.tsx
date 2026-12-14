'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import type { AnselmoUIMessage } from '@/app/api/chat/route'
import { ModelBadge } from './ModelBadge'
import { Respuesta } from './markdown'
import { RetirementMap } from './retirement-map'
import { SourceList } from './source-list'
import { DemoSelector } from './demo-selector'
import { AudioInput } from './audio-input'
import { preparar, etiqueta, type Plan } from '@/lib/plan'
import { demoId } from '@/lib/demo-cases'
import { SESSION_STORAGE_KEY, type Perfil } from '@/lib/profile'
import { borrarCaso, cargarCaso, guardarCaso, leer } from '@/lib/storage'
import { aviso, invalidarToken, tokenChat } from '@/lib/chat-client'
import { textOfMessage } from '@/lib/chat-messages'
import { MAX_CHAT_INPUT_LENGTH } from '@/lib/audio-input'

export function Consulta({ modelo }: { modelo: string }) {
  const [plan, actualizar] = useState<Plan>()
  const [temporal, temp] = useState(false)
  const [borrado, informar] = useState('')
  const [nuevo, iniciar] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [version, cambiar] = useState(0)
  useEffect(() => {
    function abrir() {
      const params = new URLSearchParams(location.search)
      const id = demoId(params.get('ejemplo'))
      actualizar(preparar(cargarCaso(id)))
      temp(params.has('temporal'))
      cambiar((v) => v + 1)
    }
    abrir()
    function storage(e: StorageEvent) {
      if (!e.key || e.key === 'anselmo:perfil:v1') abrir()
    }
    window.addEventListener('storage', storage)
    return () => window.removeEventListener('storage', storage)
  }, [])
  useEffect(() => {
    if (plan && location.hash === '#chat') document.getElementById('chat')?.focus()
  }, [plan])
  if (!plan)
    return (
      <div className="narrow" role="status">
        Preparando la consulta…
      </div>
    )
  const p = plan.p
  const hayPerfil = Object.keys(p).length > 0
  function confirmar(p: Perfil) {
    if (!p.simulado) temp(!guardarCaso(p))
    actualizar(preparar(p))
    cambiar((v) => v + 1)
  }
  function borrar() {
    dialog.current?.close()
    if (p.simulado) {
      location.replace('/consulta')
      return
    }
    const ok = borrarCaso()
    invalidarToken()
    actualizar(preparar({}))
    cambiar((v) => v + 1)
    informar(
      ok
        ? 'Se borraron los datos y la conversación de este caso.'
        : 'El navegador bloqueó el borrado. Revisá los datos del sitio en tu navegador.',
    )
    temp(false)
    if (nuevo && ok) location.replace('/contratar/perfil')
  }
  return (
    <div className="narrow stack consulta">
      {p.simulado && (
        <div className="between warn demo">
          <strong>Caso simulado</strong>
          <a href="/consulta">Volver a mi caso</a>
        </div>
      )}
      {temporal && <p className="warn">El navegador no permite guardar cambios. Copiá la carpeta antes de salir.</p>}
      {borrado && (
        <p role="status" className="notice">
          {borrado}
        </p>
      )}
      {hayPerfil && <RetirementMap key={version} plan={plan} confirmar={confirmar} />}
      <ConsultaChat key={'chat' + version} plan={plan} modelo={modelo} hayPerfil={hayPerfil} />
      <div className="actions no-print">
        <DemoSelector />
        {!p.simulado && (
          <button
            className="btn outline"
            onClick={() => {
              iniciar(true)
              dialog.current?.showModal()
            }}
          >
            Empezar otro caso
          </button>
        )}
        <button
          className="link error"
          onClick={() => {
            iniciar(false)
            dialog.current?.showModal()
          }}
        >
          {p.simulado ? 'Descartar caso simulado' : 'Borrar mis datos'}
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby="confirmar">
        <div className="stack">
          <h2 id="confirmar">{nuevo ? '¿Empezar otro caso?' : '¿Borrar este caso?'}</h2>
          <p>Se eliminarán los datos del caso y su conversación en esta pestaña. Esta acción no se puede deshacer.</p>
          <div className="actions">
            <button className="btn outline" onClick={() => dialog.current?.close()}>
              Cancelar
            </button>
            <button className="btn" onClick={borrar}>
              Confirmar borrado
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}

function ConsultaChat({ plan, modelo, hayPerfil }: { plan: Plan; modelo: string; hayPerfil: boolean }) {
  const [draft, escribir] = useState('')
  const [preparing, prepararEnvio] = useState(false)
  const [failure, fallo] = useState('')
  const [copied, copiar] = useState('')
  const [listeningToAudio, setListeningToAudio] = useState(false)
  const [audioVersion, setAudioVersion] = useState(0)
  const ultimo = useRef('')
  const lock = useRef(false)
  const activo = useRef(true)
  const p = plan.p
  const preguntas = [
    plan.r.tareasDeCuidado
      ? '¿Cómo acredito las tareas de cuidado?'
      : plan.r.advertencias.length
        ? '¿Qué tengo que confirmar con la caja?'
        : '¿Cómo reviso los aportes?',
    '¿Qué documentación hace falta?',
  ]
  const transport = useMemo(
    () =>
      new DefaultChatTransport<AnselmoUIMessage>({
        api: '/api/chat',
        credentials: 'same-origin',
        fetch: async (input, init) => {
          const res = await fetch(input, init)
          if (!res.ok) {
            if (res.status === 403) invalidarToken()
            throw new Error(aviso(res.status))
          }
          return res
        },
        prepareSendMessagesRequest: ({ messages, body, ...rest }) => ({
          ...rest,
          body: {
            ...body,
            messages: messages.slice(-60),
            perfil: p,
            sessionId: p.simulado ? null : leer(SESSION_STORAGE_KEY),
          },
        }),
      }),
    [p],
  )
  const { messages, status, sendMessage, stop, setMessages, clearError } = useChat<AnselmoUIMessage>({
    transport,
    onError: (err) => {
      escribir((t) => t || ultimo.current)
      fallo(
        err.message.startsWith('No se pudo') || /límite|disponible|consultas/.test(err.message)
          ? err.message
          : aviso(0),
      )
    },
  })
  useEffect(() => {
    activo.current = true
    return () => {
      activo.current = false
      void stop()
    }
  }, [stop])
  const completedAssistantId = status === 'ready' && messages.at(-1)?.role === 'assistant' ? messages.at(-1)?.id : ''
  useEffect(() => {
    if (!completedAssistantId) return
    const question = [...messages].reverse().find((message) => message.role === 'user')
    if (!question) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById('message-' + question.id)
      ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' })
  }, [completedAssistantId, messages])
  const busy = preparing || status === 'submitted' || status === 'streaming'
  async function send() {
    const text = draft.trim()
    if (!text || busy || lock.current) return
    lock.current = true
    prepararEnvio(true)
    fallo('')
    clearError()
    try {
      const chatToken = await tokenChat()
      if (!activo.current) return
      const last = messages.at(-1)
      if (last?.role === 'user') setMessages(messages.slice(0, -1))
      ultimo.current = text
      escribir('')
      prepararEnvio(false)
      await sendMessage({ text }, { body: { chatToken } })
    } catch (e) {
      fallo(e instanceof Error && !(e instanceof TypeError) ? e.message : aviso(0))
    } finally {
      prepararEnvio(false)
      lock.current = false
    }
  }
  const Heading = hayPerfil ? 'h2' : 'h1'
  return (
    <section id="chat" tabIndex={-1} className="stack panel">
      <div className="between">
        <div className="actions">
          <Image src="/images/avatar.webp" width={60} height={60} className="rounded-full" alt="" />
          <Heading>Hablá con Anselmo</Heading>
        </div>
        {!!messages.length && (
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              setListeningToAudio(false)
              setAudioVersion((current) => current + 1)
              ultimo.current = ''
              copiar('')
              setMessages([])
              escribir('')
              fallo('')
              clearError()
            }}
          >
            Nueva conversación
          </button>
        )}
      </div>
      <p className="muted">
        {etiqueta(p)}
        {modelo}
      </p>
      {!hayPerfil && (
        <p>
          Podés preguntar sin perfil o <a href="/contratar/perfil">completar el formulario</a> para ver tu mapa
          jubilatorio.
        </p>
      )}
      {hayPerfil && (
        <details>
          <summary>Cuenta del perfil original</summary>
          {plan.cuenta.map((c) => (
            <p key={c}>{c}</p>
          ))}
        </details>
      )}
      <div role="log" aria-label="Mensajes" aria-live="polite" aria-busy={busy} className="stack">
        {messages.map((m) => {
          const text = textOfMessage(m)
          if (m.role === 'user')
            return (
              <p id={'message-' + m.id} className="user-message notice pre" key={m.id}>
                {etiqueta(p)}
                {text}
              </p>
            )
          const fuentes = m.metadata?.sources ?? []
          const tele = m.metadata?.telemetry
          return (
            <article
              id={messages.at(-1) === m ? 'ultima' : undefined}
              tabIndex={-1}
              className="stack reply"
              key={m.id}
            >
              {p.simulado && !text.includes('Caso simulado') && <strong>Caso simulado</strong>}
              <Respuesta text={text} />
              {!!fuentes.length && <SourceList fuentes={fuentes} />}
              {tele && m.metadata?.mode === 'llm' && (
                <details>
                  <summary>Detalles técnicos de la IA</summary>
                  <ModelBadge telemetry={tele} className="max-w-full" />
                </details>
              )}
              <div className="actions no-print">
                <button
                  className="link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        (text.includes('Caso simulado') ? '' : etiqueta(p)) +
                          text +
                          '\n' +
                          fuentes.map((f) => f.url).join('\n'),
                      )
                      copiar(m.id)
                    } catch {
                      copiar('error')
                    }
                  }}
                >
                  {copied === m.id ? 'Copiado' : 'Copiar respuesta'}
                </button>
                <button
                  className="link"
                  onClick={() => {
                    document.body.classList.add('print-chat')
                    window.print()
                    document.body.classList.remove('print-chat')
                  }}
                >
                  Imprimir conversación
                </button>
              </div>
            </article>
          )
        })}
      </div>
      {copied === 'error' && <p role="alert">No se pudo copiar.</p>}
      {!messages.length && (
        <div className="actions">
          {preguntas.map((q) => (
            <button
              key={q}
              className="btn outline compact"
              disabled={busy || listeningToAudio}
              onClick={() => {
                escribir(q)
                document.getElementById('pregunta')?.focus()
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <div role="status">
        {busy ? (
          <>
            <p>Preparando la respuesta…</p>
            {hayPerfil && <p className="notice">{plan.cuenta[0]}</p>}
          </>
        ) : (
          messages.at(-1)?.role === 'assistant' && <a href="#ultima">Leer la última respuesta</a>
        )}
      </div>
      {failure && (
        <p className="warn" role="alert">
          {failure} {messages.at(-1)?.role === 'assistant' ? 'La respuesta puede estar incompleta.' : ''}
        </p>
      )}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <label>
          Escribí tu pregunta
          <textarea
            rows={3}
            maxLength={MAX_CHAT_INPUT_LENGTH}
            id="pregunta"
            value={draft}
            readOnly={listeningToAudio}
            onChange={(e) => escribir(e.target.value)}
          />
        </label>
        <AudioInput
          key={`audio-${audioVersion}`}
          value={draft}
          disabled={busy}
          onChange={escribir}
          onListeningChange={setListeningToAudio}
        />
        <p className="muted">
          Al enviar, el servidor procesa tu conversación y el perfil disponible. Si hay IA activa, también los procesa
          su proveedor. No incluyas nombres, DNI, CUIL ni claves.
        </p>
        <div className="actions">
          {failure && !draft && messages.some((m) => m.role === 'user') ? (
            <button
              type="button"
              className="btn"
              disabled={listeningToAudio}
              onClick={() => {
                escribir(textOfMessage(messages.filter((m) => m.role === 'user').at(-1)!))
                document.getElementById('pregunta')?.focus()
              }}
            >
              Recuperar pregunta
            </button>
          ) : null}
          <button type="submit" className="btn" disabled={busy || listeningToAudio || !draft.trim()}>
            {failure ? 'Reintentar' : 'Enviar'}
          </button>
          {busy && !preparing && (
            <button
              type="button"
              className="btn outline"
              onClick={() => {
                void stop()
                fallo('Detuviste la respuesta.')
              }}
            >
              Detener
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
