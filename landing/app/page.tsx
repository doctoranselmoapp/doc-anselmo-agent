import { PaymentSection } from '@/components/payment-section'
import { ScrollStory } from '@/components/scroll-story'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export default function Page() {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido">
        <ScrollStory />
        <section id="chat" aria-label="Contratar a Anselmo" className="scroll-mt-20 px-6 py-24">
          <PaymentSection />
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
