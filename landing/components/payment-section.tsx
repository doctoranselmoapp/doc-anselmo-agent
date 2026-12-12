import { Button } from '@/components/ui/button'
import { formatAccessPrice } from '@/lib/pricing'

export function PaymentSection() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-3xl border border-border bg-card p-8">
      <h2 className="text-3xl font-semibold tracking-tight text-balance text-foreground">Hablá con Anselmo</h2>
      <p className="text-pretty text-muted-foreground">
        Pagás una vez y chateás con Anselmo por el trámite de tu jubilación.
      </p>
      <p className="text-4xl font-semibold tracking-tight text-foreground">{formatAccessPrice()}</p>
      <form action="/api/checkout" method="post">
        <Button type="submit" size="lg" className="h-12 w-full text-base">
          Pagar y empezar
        </Button>
      </form>
    </div>
  )
}
