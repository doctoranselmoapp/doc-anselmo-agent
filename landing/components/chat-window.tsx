'use client'

import Image from 'next/image'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage } from 'ai'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const GREETING = 'Hola, soy Anselmo. Contame tu edad y cuántos años de aportes tenés.'

type ChatWindowProps = {
  sessionId: string
}

export function ChatWindow({ sessionId }: ChatWindowProps) {
  const transport = useMemo(
    () => new DefaultChatTransport({ api: '/api/chat', body: { sessionId } }),
    [sessionId],
  )
  const { messages, sendMessage, status, error } = useChat({ transport })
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
        {messages.map(message => (
          <Bubble key={message.id} isOwn={message.role === 'user'}>
            {getMessageText(message)}
          </Bubble>
        ))}
        <div ref={endRef} />
      </div>

      {error ? (
        <p role="alert" className="px-4 pb-2 text-sm text-muted-foreground">
          No pude responder. Probá de nuevo.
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
      <p className="text-pretty">{children}</p>
    </div>
  )
}
