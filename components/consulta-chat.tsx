'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import type { AnselmoUIMessage } from '@/app/api/chat/route'
import { PlanCompleto } from './plan-completo'
import { Respuesta } from './markdown'
import { SourceList } from './source-list'
import { AudioInput } from './audio-input'
import { borrarCaso } from '@/lib/storage'
import { aviso, invalidarToken, tokenChat } from '@/lib/chat-client'
import { textOfMessage } from '@/lib/chat-messages'
import { MAX_CHAT_INPUT_LENGTH } from '@/lib/audio-input'

const historyKey = 'anselmo:chat:v1'
export function Consulta() {
  const [initial, setInitial] = useState<AnselmoUIMessage[]>()
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(historyKey) || '[]')
      setInitial(Array.isArray(saved) ? saved : [])
    } catch { setInitial([]) }
  }, [])
  return <div className="narrow consulta">{initial && <ConsultaChat initial={initial}/>}</div>
}

function ConsultaChat({initial}: {initial: AnselmoUIMessage[]}) {
  const [draft, escribir] = useState('')
  const [preparing, prepararEnvio] = useState(false)
  const [failure, fallo] = useState('')
  const [copied, copiar] = useState('')
  const [listeningToAudio, setListeningToAudio] = useState(false)
  const [audioVersion, setAudioVersion] = useState(0)
  const lock = useRef(false)
  const activo = useRef(true)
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
            messages: messages.slice(-60).map(m => ({ id: m.id, role: m.role, content: textOfMessage(m) })),
          },
        }),
      }),
    [],
  )
  const { messages, status, sendMessage, stop, setMessages, clearError } = useChat<AnselmoUIMessage>({
    transport,
    messages: initial,
    onError: (err) => {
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
  useEffect(() => {
    if (status !== 'ready') return
    try {
      if(messages.length) sessionStorage.setItem(historyKey, JSON.stringify(messages.slice(-60)))
      else sessionStorage.removeItem(historyKey)
    } catch { /* La consulta también funciona en memoria. */ }
  }, [messages, status])
  return (
    <section id="chat" tabIndex={-1} className="stack">
      <div className="between">
        <div className="actions">
          <Image unoptimized src="/images/dr-anselmo.png" style={{height:60, objectFit:"cover"}} width={60} height={60} className="rounded-full" alt="" />
          <h1>Dr Anselmo</h1>
        </div>
        {!!messages.length && (
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              setListeningToAudio(false)
              setAudioVersion((current) => current + 1)
              copiar('')
              borrarCaso()
              setMessages([])
              escribir('')
              fallo('')
              clearError()
            }}
          >
            Borrar conversación
          </button>
        )}
      </div>
      {!messages.length && <p>Hola, soy Anselmo. ¿Consultás por vos o por otra persona? Para empezar, contame qué edad tiene quien se quiere jubilar.</p>}
      <div role="log" aria-label="Mensajes" aria-live="polite" aria-busy={busy} className="stack">
        {messages.map((m) => {
          const text = textOfMessage(m)
          if (m.role === 'user')
            return (
              <p id={'message-' + m.id} className="user-message notice pre" key={m.id}>

                {text}
              </p>
            )
          const fuentes = m.metadata?.sources ?? []

          return (
            <article
              id={messages.at(-1) === m ? 'ultima' : undefined}
              tabIndex={-1}
              className="stack reply"
              key={m.id}
            >
              <Respuesta text={text} />
              {!!fuentes.length && <SourceList fuentes={fuentes} />}
              <div className="actions no-print">
                <button
                  className="link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(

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
      <div role="status">
        {busy ? (
          <>
            <p>Estoy revisando tu consulta…</p>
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
      <div className="stack no-print">
        <label>
          Tu mensaje
          <textarea
            rows={3}
            maxLength={MAX_CHAT_INPUT_LENGTH}
            id="pregunta"
            value={draft}
            readOnly={listeningToAudio}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || listeningToAudio) return
              e.preventDefault()
              if (!e.repeat) void send()
            }}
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
          No incluyas nombres, DNI, CUIL ni claves.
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
          <button onClick={send} className="btn" disabled={busy || listeningToAudio || !draft.trim()}>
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
      </div>
      <PlanCompleto compacto/>
    </section>
  )
}
