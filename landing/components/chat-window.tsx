'use client'

import Image from 'next/image'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { NebiusModelBadge } from '@/components/NebiusModelBadge'
import type { AnselmoUIMessage } from '@/app/api/chat/route'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const EXAMPLE_PROMPTS = [
  'Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?',
  'Tengo 66 años, soy hombre y tengo 10 años de aportes, ¿puedo pedir la PUAM?',
]

const GREETING =
  'Hola, soy Dr Anselmo. Te doy una orientación inicial sobre jubilación en Argentina (no es asesoramiento legal ni reemplaza a ANSES; confirmá siempre en anses.gob.ar). Nunca te voy a pedir tu Clave de la Seguridad Social, tu CUIL completo ni fotos de tu DNI. Contame tu edad, sexo registrado y cuántos años de aportes tenés.'

type ChatWindowProps = {
  /** session_id de pago verificado, o null cuando los pagos están desactivados. */
  sessionId: string | null
  /** true cuando PAYMENTS_PROVIDER=none (acceso libre de prueba). */
  trialAccess?: boolean
  /** true cuando no hay NEBIUS_API_KEY y el chat responde en modo demo simulado. */
  simulated?: boolean
  /** true cuando hay NEBIUS_API_KEY pero falta NEBIUS_MODEL_ID. */
  missingModel?: boolean
}

export function ChatWindow({
  sessionId,
  trialAccess = false,
  simulated = false,
  missingModel = false,
}: ChatWindowProps) {
  const transport = useMemo(
    () => new DefaultChatTransport({ api: '/api/chat', body: { sessionId } }),
    [sessionId],
  )
  const { messages, sendMessage, status, error } = useChat<AnselmoUIMessage>({ transport })
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const isBusy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || isBusy) return
    setDraft('')
    sendMessage({ text })
  }

  return (
    <div className="mx-auto flex h-[min(680px,80svh)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-border bg-muted shadow-sm">
      <header className="flex items-center gap-3 bg-foreground px-4 py-3 text-background">
        <Image
          src="/images/dr-anselmo.png"
          alt=""
          width={40}
          height={40}
          className="size-10 rounded-full object-cover object-top"
        />
        <div>
          <p className="font-semibold">Dr Anselmo</p>
          <p className="text-sm text-background/70">en línea</p>
        </div>
      </header>

      <div role="log" aria-live="polite" className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        <Bubble isOwn={false}>{GREETING}</Bubble>
        {messages.length === 0 ? (
          <div className="mt-1 flex flex-col gap-1.5" aria-label="Ejemplos rápidos">
            <p className="text-xs font-medium text-muted-foreground">Probá con un ejemplo:</p>
            {EXAMPLE_PROMPTS.map(sample => (
              <button
                key={sample}
                type="button"
                disabled={isBusy}
                onClick={() => sendMessage({ text: sample })}
                className="rounded-2xl border border-border bg-card px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>
        ) : null}
        {messages.map(message => (
          <MessageRow key={message.id} message={message} simulated={simulated} />
        ))}
        <div ref={endRef} />
      </div>

      {trialAccess || simulated || missingModel ? (
        <div className="flex flex-wrap justify-center gap-2 border-t border-border bg-card/60 px-4 py-2 text-xs text-muted-foreground">
          {trialAccess ? <span className="rounded-full bg-secondary px-2.5 py-1">Acceso de prueba gratis</span> : null}
          {simulated ? (
            <span className="rounded-full bg-secondary px-2.5 py-1">
              Datos de ejemplo — modo demo (sin modelo conectado)
            </span>
          ) : null}
          {missingModel ? (
            <span className="rounded-full bg-secondary px-2.5 py-1">
              Falta NEBIUS_MODEL_ID — respondiendo en modo demo
            </span>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="px-4 pb-2 text-sm text-muted-foreground">
          {error.message && error.message !== 'An error occurred.' ? error.message : 'No pude responder. Probá de nuevo.'}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-border bg-card p-3">
        <Input
          value={draft}
          onChange={event => setDraft(event.target.value)}
          placeholder="Escribí un mensaje"
          aria-label="Mensaje para Anselmo"
          className="h-11 flex-1 rounded-full px-4"
        />
        <Button type="submit" disabled={isBusy || draft.trim() === ''} className="h-11 px-5">
          Enviar
        </Button>
      </form>
    </div>
  )
}

function MessageRow({ message, simulated }: { message: AnselmoUIMessage; simulated: boolean }) {
  const isOwn = message.role === 'user'
  const telemetry = message.metadata?.nebius
  const isSimulatedReply = !isOwn && (simulated || message.metadata?.mode === 'simulated')
  return (
    <div className={isOwn ? 'flex flex-col items-end gap-1' : 'flex flex-col items-start gap-1'}>
      <Bubble isOwn={isOwn}>{getMessageText(message)}</Bubble>
      {/* Badge con telemetría real de Nebius; nunca se muestra en modo demo. */}
      {!isOwn && telemetry && !isSimulatedReply ? (
        <NebiusModelBadge telemetry={telemetry} className="ml-1 max-w-full break-all" />
      ) : null}
      {isSimulatedReply ? (
        <span className="ml-1 text-[11px] text-muted-foreground">Modo demo: sin llamada a Nebius</span>
      ) : null}
    </div>
  )
}

function getMessageText(message: UIMessage): string {
  return message.parts.map(part => (part.type === 'text' ? part.text : '')).join('')
}

type BubbleProps = {
  isOwn: boolean
  children: string
}

function Bubble({ isOwn, children }: BubbleProps) {
  return (
    <div
      className={
        isOwn
          ? 'max-w-[80%] self-end rounded-2xl rounded-tr-sm bg-celeste px-3.5 py-2 text-foreground shadow-sm'
          : 'max-w-[80%] self-start rounded-2xl rounded-tl-sm bg-card px-3.5 py-2 text-foreground shadow-sm'
      }
    >
      <p className="text-pretty whitespace-pre-line">{children}</p>
    </div>
  )
}
