import { convertToModelMessages, streamText, type UIMessage } from 'ai'
import { NextResponse } from 'next/server'
import { verifyPaidSession } from '@/lib/access'
import { ANSELMO_SYSTEM_PROMPT } from '@/lib/anselmo-prompt'

const MAX_MESSAGES = 60

type ChatRequestBody = {
  messages?: UIMessage[]
  sessionId?: unknown
}

export async function POST(request: Request) {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  if (!(await verifyPaidSession(body.sessionId))) {
    return NextResponse.json({ error: 'Pago no verificado' }, { status: 402 })
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  }

  const result = streamText({
    model: 'anthropic/claude-sonnet-4.6',
    system: ANSELMO_SYSTEM_PROMPT,
    messages: await convertToModelMessages(body.messages),
  })

  return result.toUIMessageStreamResponse()
}
