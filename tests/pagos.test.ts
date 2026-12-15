import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { afterEach, test } from 'node:test'
import { PASE_DIAS, PRECIO_INFORME_ARS, REFERENCIA_PREFIJO, formatoPrecio, pagosHabilitados } from '../lib/pagos/config'
import { emitirPase, leerPaseDeRequest, validarPase } from '../lib/pagos/pase'
import {
  armarPreferencia,
  crearPreferencia,
  evaluarPago,
  obtenerPago,
  validarFirmaWebhook,
  type PagoMP,
} from '../lib/pagos/mercadopago'
import { PRODUCTION_APP_ORIGIN } from '../lib/api-guard'
import { nuevaReferenciaCheckout } from '../lib/pagos/checkout-intent'
import { resetPagoRateLimitForTests } from '../lib/pagos/rate-limit'
import { resetWebhookPaymentCacheForTests } from '../lib/pagos/webhook-payment-cache'
import { checkFreeLlmDailyQuota, resetChatQuotaForTests } from '../lib/chat-quota'
import { opcionesParaCompletar, pasosDelPlan } from '../lib/informe'
import { preparar } from '../lib/plan'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  delete process.env.MP_ACCESS_TOKEN
  delete process.env.MP_WEBHOOK_SECRET
  delete process.env.ANSELMO_BOOTSTRAP_SECRET
  resetPagoRateLimitForTests()
  resetWebhookPaymentCacheForTests()
})

const DIA = 86400_000
const aprobado = (extra: Partial<PagoMP> = {}): PagoMP => ({
  id: 123,
  status: 'approved',
  currency_id: 'ARS',
  transaction_amount: PRECIO_INFORME_ARS,
  external_reference: REFERENCIA_PREFIJO + 'abc',
  date_approved: new Date(Date.now() - DIA).toISOString(),
  ...extra,
})

test('precio y habilitación salen de config y env', () => {
  assert.equal(formatoPrecio(9900), '$ 9.900')
  assert.equal(pagosHabilitados({}), false)
  assert.equal(pagosHabilitados({ MP_ACCESS_TOKEN: '  ' }), false)
  assert.equal(pagosHabilitados({ MP_ACCESS_TOKEN: 'x' }), true)
})

test('pase firmado: válido, adulterado y vencido', () => {
  const now = Date.now()
  const { token, exp } = emitirPase('123456', now)
  assert.equal(exp, Math.floor(now / 1000) + PASE_DIAS * 86400)
  assert.deepEqual(validarPase(token, now), { paymentId: '123456', exp })
  assert.equal(validarPase(token.replace('123456', '123457'), now), null)
  assert.equal(validarPase(token.slice(0, -2) + 'xx', now), null)
  assert.equal(validarPase(token, (exp + 1) * 1000), null)
  assert.equal(validarPase('v1.abc.1.2', now), null)
  assert.equal(validarPase(undefined), null)
  const req = new Request('http://localhost/', { headers: { cookie: 'a=b; anselmo_pase=' + encodeURIComponent(token) } })
  assert.equal(leerPaseDeRequest(req, now)?.paymentId, '123456')
})

test('preferencia: precio, referencia y URLs de vuelta', () => {
  const pref = armarPreferencia('https://dr-anselmo.apps.grok.bot', REFERENCIA_PREFIJO + 'x')
  assert.equal(pref.items[0]!.unit_price, PRECIO_INFORME_ARS)
  assert.equal(pref.items[0]!.currency_id, 'ARS')
  assert.equal(pref.external_reference, REFERENCIA_PREFIJO + 'x')
  assert.equal(pref.back_urls.success, 'https://dr-anselmo.apps.grok.bot/pago/resultado?estado=ok')
  assert.equal(pref.auto_return, 'approved')
  assert.equal(pref.notification_url, 'https://dr-anselmo.apps.grok.bot/api/pagos/webhook')
  const local = armarPreferencia('http://localhost:3000')
  assert.ok(local.external_reference.startsWith(REFERENCIA_PREFIJO))
  assert.equal('auto_return' in local, false)
  assert.equal('notification_url' in local, false)
})

test('evaluarPago solo acepta pagos aprobados de este producto y monto', () => {
  assert.equal(evaluarPago(aprobado()).ok, true)
  const casos: [PagoMP | null, string][] = [
    [null, 'no_encontrado'],
    [aprobado({ status: 'pending' }), 'pendiente'],
    [aprobado({ status: 'rejected' }), 'no_aprobado'],
    [aprobado({ external_reference: 'otra-cosa' }), 'otro_producto'],
    [aprobado({ external_reference: null }), 'otro_producto'],
    [aprobado({ transaction_amount: PRECIO_INFORME_ARS - 1 }), 'monto'],
    [aprobado({ currency_id: 'USD' }), 'monto'],
    [aprobado({ date_approved: null }), 'sin_fecha'],
    [aprobado({ date_approved: new Date(Date.now() - (PASE_DIAS + 1) * DIA).toISOString() }), 'vencido'],
  ]
  for (const [pago, motivo] of casos) assert.deepEqual(evaluarPago(pago), { ok: false, motivo })
})

test('firma de webhook de Mercado Pago (x-signature)', () => {
  const secret = 'clave-de-prueba'
  const ts = '1704908010'
  const manifest = 'id:123456;request-id:req-1;ts:' + ts + ';'
  const v1 = createHmac('sha256', secret).update(manifest).digest('hex')
  const base = { xRequestId: 'req-1', dataId: '123456', secret }
  assert.equal(validarFirmaWebhook({ ...base, xSignature: 'ts=' + ts + ',v1=' + v1 }), true)
  assert.equal(validarFirmaWebhook({ ...base, xSignature: ' ts=' + ts + ' , v1=' + v1.toUpperCase() }), true)
  assert.equal(validarFirmaWebhook({ ...base, dataId: '999', xSignature: 'ts=' + ts + ',v1=' + v1 }), false)
  assert.equal(validarFirmaWebhook({ ...base, secret: 'otra', xSignature: 'ts=' + ts + ',v1=' + v1 }), false)
  assert.equal(validarFirmaWebhook({ ...base, xSignature: null }), false)
  assert.equal(validarFirmaWebhook({ ...base, xSignature: 'ts=' + ts + ',v1=' + v1, now: 0, toleranciaSeg: 300 }), false)
  // data.id alfanumérico va en minúsculas
  const v1b = createHmac('sha256', secret).update('id:abc;ts:' + ts + ';').digest('hex')
  assert.equal(validarFirmaWebhook({ xSignature: 'ts=' + ts + ',v1=' + v1b, xRequestId: null, dataId: 'ABC', secret }), true)
})

test('crearPreferencia usa el token del env y devuelve init_point', async () => {
  await assert.rejects(crearPreferencia('https://x.test'), /not_configured/)
  process.env.MP_ACCESS_TOKEN = 'TEST-token'
  let auth = ''
  let body: { items: { unit_price: number }[] } | null = null
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    auth = new Headers(init.headers).get('authorization') ?? ''
    body = JSON.parse(String(init.body))
    return new Response(JSON.stringify({ id: 'pref-1', init_point: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1' }))
  }) as typeof fetch
  const r = await crearPreferencia('https://dr-anselmo.apps.grok.bot')
  assert.equal(auth, 'Bearer TEST-token')
  assert.equal(body!.items[0]!.unit_price, PRECIO_INFORME_ARS)
  assert.match(r.url, /^https:\/\/www\.mercadopago\.com\.ar\//)
})

test('obtenerPago valida el id antes de llamar a la API', async () => {
  process.env.MP_ACCESS_TOKEN = 'TEST-token'
  let llamadas = 0
  globalThis.fetch = (async () => {
    llamadas++
    return new Response('{}', { status: 404 })
  }) as typeof fetch
  assert.equal(await obtenerPago('../etc'), null)
  assert.equal(llamadas, 0)
  assert.equal(await obtenerPago('42'), null)
  assert.equal(llamadas, 1)
})

test('confirmar: verifica contra la API y deja cookie de pase', async () => {
  process.env.ANSELMO_BOOTSTRAP_SECRET = 'x'.repeat(40)
  const intent = nuevaReferenciaCheckout()
  const { POST } = await import('../app/api/pagos/confirmar/route')
  const req = (id: string, body: object = { paymentId: id }, cookie = `anselmo_checkout=${intent.token}`) =>
    new Request(`${PRODUCTION_APP_ORIGIN}/api/pagos/confirmar`, {
      method: 'POST',
      headers: {
        origin: PRODUCTION_APP_ORIGIN,
        'content-type': 'application/json',
        cookie,
      },
      body: JSON.stringify(body),
    })
  const sinToken = await POST(req('1'))
  assert.equal(sinToken.status, 503)
  process.env.MP_ACCESS_TOKEN = 'TEST-token'
  let pago: PagoMP = aprobado({ id: 777, external_reference: intent.referencia })
  globalThis.fetch = (async (url: string) => {
    assert.match(String(url), /\/v1\/payments\/777$/)
    return new Response(JSON.stringify(pago))
  }) as typeof fetch
  const ok = await POST(req('777'))
  assert.equal(ok.status, 200)
  const cookie = ok.headers.get('set-cookie') ?? ''
  assert.match(cookie, /anselmo_pase=v1\.777\./)
  assert.match(cookie, /HttpOnly/i)
  let llamadasSinAuth = 0
  globalThis.fetch = (async () => {
    llamadasSinAuth++
    return new Response(JSON.stringify(aprobado()))
  }) as typeof fetch
  const sinCheckout = await POST(req('777', { paymentId: '777' }, ''))
  assert.equal(sinCheckout.status, 403)
  assert.equal(llamadasSinAuth, 0)
  pago = aprobado({
    id: 888,
    external_reference: intent.referencia,
    payer: { email: 'payer@example.com' },
  })
  globalThis.fetch = (async () => new Response(JSON.stringify(pago))) as typeof fetch
  const recovery = await POST(req('888', { paymentId: '888', email: 'payer@example.com' }, ''))
  assert.equal(recovery.status, 200)
  pago = aprobado({ id: 777, status: 'rejected', external_reference: intent.referencia })
  globalThis.fetch = (async () => new Response(JSON.stringify(pago))) as typeof fetch
  const no = await POST(req('777'))
  assert.equal(no.status, 402)
  assert.equal(no.headers.get('set-cookie'), null)
  assert.equal((await POST(req('abc'))).status, 400)
})

test('webhook: rechaza firma inválida cuando hay MP_WEBHOOK_SECRET', async () => {
  const { POST } = await import('../app/api/pagos/webhook/route')
  process.env.MP_WEBHOOK_SECRET = 'secreto'
  process.env.MP_ACCESS_TOKEN = 'TEST-token'
  const r = await POST(
    new Request('http://localhost/api/pagos/webhook?data.id=1&type=payment', {
      method: 'POST',
      headers: { 'x-signature': 'ts=1,v1=' + 'a'.repeat(64), 'x-request-id': 'r' },
      body: JSON.stringify({ type: 'payment', data: { id: '1' } }),
    }),
  )
  assert.equal(r.status, 401)
})

test('webhook: sin MP_WEBHOOK_SECRET consulta igual el pago en la API de MP', async () => {
  const { POST } = await import('../app/api/pagos/webhook/route')
  process.env.MP_ACCESS_TOKEN = 'TEST-token'
  delete process.env.MP_WEBHOOK_SECRET
  let llamadas = 0
  globalThis.fetch = (async (url: string) => {
    assert.match(String(url), /\/v1\/payments\/42$/)
    llamadas++
    return new Response(JSON.stringify(aprobado({ id: 42 })))
  }) as typeof fetch
  const res = await POST(
    new Request('http://localhost/api/pagos/webhook?data.id=42&type=payment', {
      method: 'POST',
      body: JSON.stringify({ type: 'payment', data: { id: '42' } }),
    }),
  )
  assert.equal(res.status, 200)
  assert.equal(llamadas, 1)
  const cached = await POST(
    new Request('http://localhost/api/pagos/webhook?data.id=42&type=payment', {
      method: 'POST',
      body: JSON.stringify({ type: 'payment', data: { id: '42' } }),
    }),
  )
  assert.equal(cached.status, 200)
  assert.equal(llamadas, 1)
  const sinId = await POST(
    new Request('http://localhost/api/pagos/webhook?type=payment', { method: 'POST', body: JSON.stringify({ type: 'payment' }) }),
  )
  assert.equal(sinId.status, 400)
  delete process.env.MP_ACCESS_TOKEN
  globalThis.fetch = realFetch
  const sinToken = await POST(
    new Request('http://localhost/api/pagos/webhook?data.id=1&type=payment', { method: 'POST', body: '{}' }),
  )
  assert.equal(sinToken.status, 503)
})

test('cupo de IA: con pase es más amplio que el gratis', () => {
  resetChatQuotaForTests()
  for (let i = 0; i < 6; i++) assert.equal(checkFreeLlmDailyQuota('ip', 1).allowed, true)
  assert.equal(checkFreeLlmDailyQuota('ip', 1).allowed, false)
  for (let i = 0; i < 50; i++) assert.equal(checkFreeLlmDailyQuota('pase:1', 1, 100).allowed, true)
})

test('informe completo: opciones y plan paso a paso según el caso', () => {
  const plan = preparar({ sexo: 'mujer', edad: 62, aniosAportes: 22, hijos: 2 })
  const opciones = opcionesParaCompletar(plan)
  assert.ok(opciones.some((o) => /tareas de cuidado/i.test(o.titulo)))
  assert.ok(opciones.some((o) => /Seguir aportando/.test(o.titulo)))
  const pasos = pasosDelPlan(plan)
  assert.equal(pasos[0]!.cuando, 'Esta semana')
  assert.ok(pasos.every((e) => e.pasos.length > 0))
  const cumple = preparar({ sexo: 'varon', edad: 66, aniosAportes: 32 })
  assert.ok(pasosDelPlan(cumple).some((e) => e.pasos.some((x) => /turno en ANSES/.test(x))))
})

test('la asesoría dura exactamente tres semanas', async () => {
  const config = await import('../lib/pagos/config')
  assert.equal(config.PASE_DIAS, 21)
  assert.equal(config.PRECIO_INFORME_ARS, 9900)
})
