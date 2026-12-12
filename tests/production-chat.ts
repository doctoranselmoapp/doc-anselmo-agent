import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { PRODUCTION_APP_ORIGIN as origin } from '../lib/api-guard'
import { GET as session } from '../app/api/chat/session/route'
import { GET as bootstrap } from '../app/api/chat/bootstrap/route'
import { POST } from '../app/api/chat/route'
import { resetRateLimitForTests } from '../lib/chat-rate-limit'

async function run() {
  assert.equal(process.env.NODE_ENV, 'production')
  delete process.env.GROQ_API_KEY
  delete process.env.ANSELMO_BOOTSTRAP_SECRET
  delete process.env.ANSCELMO_BOOTSTRAP_SECRET
  const req = (from = origin, cookie = '', body?: object) =>
    new Request(origin + '/api/chat', {
      headers: { origin: from, cookie },
      method: body ? 'POST' : 'GET',
      body: JSON.stringify(body),
    })
  assert.equal((await bootstrap(req())).status, 503)
  process.env.ANSELMO_BOOTSTRAP_SECRET = randomBytes(32).toString('hex')
  assert.equal((await session(req('https://example.org'))).status, 403)
  assert.equal((await session(req(origin + '.example.org'))).status, 403)
  const s = await session(req())
  const cookie = s.headers.get('set-cookie')!.split(';')[0]
  assert.match(cookie, /^anselmo_bs=/)
  const { token, expiresInSec } = await (await bootstrap(req(origin, cookie))).json()
  assert.ok(expiresInSec > 0)
  const body = {
    sessionId: null,
    chatToken: token,
    perfil: { edad: 60, sexo: 'mujer', aniosAportes: 20, hijos: 2, simulado: true },
    messages: [{ role: 'user', content: '¿Qué documentación hace falta?' }],
  }
  assert.equal((await POST(req(origin, '', body))).status, 403)
  assert.equal((await POST(req(origin, cookie + 'x', body))).status, 403)
  assert.equal((await POST(req(origin, cookie, { ...body, chatToken: 'otro' }))).status, 403)
  const res = await POST(req(origin, cookie, body))
  assert.equal(res.status, 200)
  const stream = await res.text()
  for (const t of ['Caso simulado', 'Respuesta simulada', '30 − 20 = 10', 'Solo si', 'text-delta'])
    assert.ok(stream.includes(t), t)
  assert.doesNotMatch(stream, /telemetry/)
  assert.equal((await POST(req(origin, cookie, body))).status, 429)
  resetRateLimitForTests()
  const conflict = await POST(
    req(origin, cookie, { ...body, messages: [{ role: 'user', content: 'Tengo 27 años de aportes' }] }),
  )
  assert.match(await conflict.text(), /Editar mis datos/)
  // Flujo AI SDK real con transporte del proveedor interceptado en memoria.
  process.env.LLM_PROVIDER = 'groq'
  process.env.GROQ_API_KEY = 'simulado'
  for (const delta of ['Faltan 8 años', 'Revisá los recibos.']) {
    globalThis.fetch = async () =>
      new Response(
        'data: ' +
          JSON.stringify({
            id: 'simulado',
            object: 'chat.completion.chunk',
            model: 'simulado',
            created: 1,
            choices: [{ index: 0, delta: { role: 'assistant', content: delta }, finish_reason: 'stop' }],
            usage: { completion_tokens: 4, prompt_tokens: 2, total_tokens: 6 },
          }) +
          '\n\ndata: [DONE]\n\n',
        { headers: { 'Content-Type': 'text/event-stream' } },
      )
    const real = await (await POST(req(origin, cookie, body))).text()
    assert.doesNotMatch(real, /Faltan 8 años/)
    assert.match(real, /30 − 20 = 10/)
    if (delta.startsWith('Revisá')) {
      assert.match(real, /telemetry/)
      assert.ok(real.includes(delta))
    } else assert.doesNotMatch(real, /telemetry/)
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
