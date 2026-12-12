import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Button } from '@/components/ui/button'
import { getPaymentsProvider } from '@/lib/payments'
import { formatAccessPrice, getAccessPrice } from '@/lib/pricing'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Contratar a Anselmo | Dr Anselmo' }

const INCLUYE = [
  'Te digo si ya te podés jubilar o cuánto te falta, con el cálculo de edad y aportes.',
  'Revisamos tus opciones: régimen general, regímenes especiales, tareas de cuidado, moratoria vigente y PUAM.',
  'Te armo un plan de acción paso a paso, con los papeles a juntar y a dónde ir.',
  'Cada respuesta trae sus fuentes oficiales (ANSES, Boletín Oficial, argentina.gob.ar).',
  'Podés copiar o imprimir tu plan para llevarlo a ANSES o a tu caja.',
]

export default function ContratarPage() {
  const provider = getPaymentsProvider()
  const price = provider.requiresPayment ? getAccessPrice() : null

  return (
    <>
      <SiteHeader cta={null} />
      <main id="contenido" className="px-5 py-12 md:py-20">
        <div className="mx-auto flex max-w-2xl flex-col gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-base font-medium text-muted-foreground">Paso 1 de 2</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">Contratar a Anselmo</h1>
            <p className="text-xl text-pretty text-muted-foreground">
              Anselmo es un agente de inteligencia artificial especialista en jubilaciones en Argentina. Te orienta
              y arma tu plan; el trámite lo hacés vos en ANSES o en tu caja, sabiendo qué pedir.
            </p>
          </div>

          <section className="flex flex-col gap-6 rounded-3xl border-2 border-foreground/15 bg-card p-7 md:p-9" aria-labelledby="plan">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="plan" className="text-2xl font-semibold md:text-3xl">
                {provider.requiresPayment ? 'Acceso a Anselmo' : 'Beta gratuita'}
              </h2>
              {provider.requiresPayment && price ? (
                <span className="text-3xl font-semibold">{formatAccessPrice(price)}</span>
              ) : !provider.requiresPayment ? (
                <span className="rounded-full bg-celeste/30 px-3 py-1 text-base font-medium">Sin costo</span>
              ) : null}
            </div>
            <ul className="flex flex-col gap-3 text-lg leading-relaxed">
              {INCLUYE.map(item => (
                <li key={item} className="flex gap-3">
                  <span aria-hidden className="mt-1 font-semibold text-celeste">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {provider.requiresPayment ? (
              price ? (
                <form action="/api/checkout" method="post">
                  <Button type="submit" size="lg" className="h-14 w-full text-lg">
                    Pagar y empezar
                  </Button>
                </form>
              ) : (
                <p role="alert" className="text-lg text-destructive">
                  El pago no está configurado todavía. Volvé a intentar más tarde.
                </p>
              )
            ) : (
              <Button size="lg" className="h-14 w-full text-lg" nativeButton={false} render={<a href="/contratar/perfil" />}>
                Empezar gratis
              </Button>
            )}
            <p className="text-base text-muted-foreground">
              No pedimos tarjeta, contraseñas ni la clave de Mi ANSES. Tus datos quedan guardados solo en este
              dispositivo.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
