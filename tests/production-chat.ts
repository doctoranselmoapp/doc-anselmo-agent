import { resetChatQuotaForTests } from '../lib/chat-quota'
import { resetGlobalLlmBudgetForTests } from '../lib/chat-llm-budget'
import { extraerDatosDelTexto } from '../lib/consulta'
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
  for (let i = 4; i < 15; i++) assert.equal((await POST(req(origin, cookie, { ...body, chatToken: "otro" }))).status, 403)
  assert.equal((await POST(req(origin, cookie, body))).status, 429)
  resetRateLimitForTests()
  const conflict = await POST(
    req(origin, cookie, { ...body, messages: [{ role: 'user', content: 'Tengo 27 años de aportes' }] }),
  )
  assert.match(await conflict.text(), /Qué dato es el correcto/)
  // El chat web no envía un perfil. El motor tiene que entender respuestas cortas.
  resetRateLimitForTests()
  const mensajes = [
    { role: 'user', content: 'Para mí, soy mujer de 61 años' },
    { role: 'assistant', content: '¿Cuántos años de aportes tenés?' },
    { role: 'user', content: '24' },
  ]
  const charla = await POST(req(origin, cookie, { chatToken: token, messages: mensajes }))
  assert.equal(charla.status, 200)
  assert.match(await charla.text(), /En qué trabajaste/)
  resetRateLimitForTests()
  // Flujo AI SDK real con transporte del proveedor interceptado en memoria.
  process.env.LLM_PROVIDER = 'groq'
  process.env.GROQ_API_KEY = 'simulado'
  const relato = 'Hola, tengo 64 años, soy varón y aporté 23 años, todo a ANSES: 18 como autónomo y 5 en relación de dependencia.'
  const consulta = '¿Me conviene entrar en una moratoria o seguir aportando hasta los 65? Explicamelo simple.'
  const datos = extraerDatosDelTexto(relato)
  assert.equal(datos.edad, 64)
  assert.equal(datos.aniosAportes, 23)
  assert.deepEqual(datos.cajas, ['ANSES'])
  assert.deepEqual(extraerDatosDelTexto('Todo a ANSES').cajas, ['ANSES'])
  const pedidos: string[] = []
  globalThis.fetch = async (_, init) => {
    pedidos.push(String(init?.body))
    const content = 'Compará las alternativas. ¿En qué provincia fue?'
    const chunk = { id: 'test', model: 'test', created: 1, object: 'chat.completion.chunk',
      choices: [{ index: 0, delta: { role: 'assistant', content }, finish_reason: 'stop' }] }
    return new Response('data: ' + JSON.stringify(chunk) + '\n\ndata: [DONE]\n\n',
      { headers: { 'Content-Type': 'text/event-stream' } })
  }
  async function conversar(...textos: string[]) {
    const messages = textos.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }))
    const stream = await (await POST(req(origin, cookie, { chatToken: token, messages }))).text()
    return stream.split('\n').filter(l => l.includes('"text-delta"')).map(l => JSON.parse(l.slice(6)).delta).join('')
  }
  const inicio = await conversar(relato)
  assert.match(inicio, /provincia/)
  assert.doesNotMatch(inicio, /aportes tenés|qué caja/i)
  assert.equal(pedidos.length, 1)
  const respuesta = await conversar(relato, inicio, consulta)
  assert.match(respuesta, /Compará las alternativas/)
  assert.equal(pedidos.length, 2)
  assert.ok(pedidos[1].includes(consulta))
  assert.ok(!JSON.parse(pedidos[1]).tools)
  const libre = 'En la escuela del barrio me dijeron que algunos períodos no figuran'
  assert.match(await conversar(libre), /Compará las alternativas/)
  assert.ok(pedidos[2].includes(libre))
  await conversar('Soy mujer de 61 años', '¿Cuántos años de aportes tenés?', '24')
  assert.equal(pedidos.length, 3)
  resetChatQuotaForTests()
  resetGlobalLlmBudgetForTests()
  resetRateLimitForTests()
  for (const delta of ['', 'Revisá los recibos.', Array(6).fill('- Buscá la certificación de servicios y revisá si los períodos trabajados coinciden con los que figuran en tu historia laboral').join('\n\n'),
    '¿Aportó a ANSES?', '**En 3 años (', 'Declaraste 20 años de aportes.']) {
    let intentos = 0
    globalThis.fetch = async (_, init) => {
      intentos++
      assert.equal(JSON.parse(String(init?.body)).model, intentos === 1 ? 'openai/gpt-oss-120b' : 'openai/gpt-oss-20b')
      if (delta === 'Revisá los recibos.' && intentos === 1) return new Response('limit', { status: 429 })
      return new Response(
        'data: ' +
          JSON.stringify({
            id: 'simulado',
            object: 'chat.completion.chunk',
            model: 'simulado',
            created: 1,
            choices: [{ index: 0, delta: { role: 'assistant', content: delta }, finish_reason: delta.startsWith('**') ? 'length' : 'stop' }],
            usage: { completion_tokens: 4, prompt_tokens: 2, total_tokens: 6 },
          }) +
          '\n\ndata: [DONE]\n\n',
        { headers: { 'Content-Type': 'text/event-stream' } },
      )
    }
    const real = await (await POST(req(origin, cookie, body))).text()
    assert.equal(intentos, !delta || delta.startsWith('**') || delta === 'Revisá los recibos.' ? 2 : 1)
    assert.match(real, /30 − 20 = 10/)
    assert.doesNotMatch(real, /En 3 años/)
    if (delta && !delta.startsWith('**')) {
      assert.match(real, /telemetry/)
      assert.ok(real.includes(JSON.stringify(delta).slice(1, -1)))
    } else assert.doesNotMatch(real, /telemetry/)
  }
  const agotado = await POST(req(origin, cookie, body))
  assert.equal(agotado.headers.get('X-Anselmo-Demo-Reason'), 'daily_quota')
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
