import { ChatWindow } from '@/components/chat-window'
import { PaymentSection } from '@/components/payment-section'
import { ScrollStory } from '@/components/scroll-story'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { verifyPaidSession } from '@/lib/access'

type HomePageProps = {
  searchParams: Promise<{ session_id?: string | string[] }>
}

export default async function Page({ searchParams }: HomePageProps) {
  const { session_id: sessionParam } = await searchParams
  const paidSessionId = (await verifyPaidSession(sessionParam)) ? (sessionParam as string) : null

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
        <section id="chat" aria-label="Cobro y chat con Anselmo" className="scroll-mt-20 px-6 py-24">
          {paidSessionId ? <ChatWindow sessionId={paidSessionId} /> : <PaymentSection />}
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
