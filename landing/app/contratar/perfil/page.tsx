import type { Metadata } from 'next'
import { ProfileForm } from '@/components/profile-form'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = { title: 'Contale tu caso a Anselmo | Dr Anselmo' }

export default function PerfilPage() {
  return (
    <>
      <SiteHeader cta={null} />
      <main id="contenido" className="px-5 py-12 md:py-16">
        <div className="mx-auto flex max-w-2xl flex-col gap-8">
          <div className="flex flex-col gap-3">
            <p className="text-base font-medium text-muted-foreground">Paso 2 de 2</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">Contale tu caso</h1>
            <p className="text-xl text-pretty text-muted-foreground">
              Solo te pedimos la edad y el sexo que figura en tu DNI. Todo lo demás es opcional y ayuda a que la
              respuesta sea más precisa. Si no sabés un dato, dejalo en blanco.
            </p>
          </div>
          <ProfileForm />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
