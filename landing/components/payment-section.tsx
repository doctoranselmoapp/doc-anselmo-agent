import { Button } from '@/components/ui/button'

/** Cierre de la home: lleva al flujo "Contratar a Anselmo". */
export function PaymentSection() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 rounded-3xl border border-border bg-card p-8 md:p-10">
      <h2 className="text-3xl font-semibold tracking-tight text-balance text-foreground md:text-4xl">Hablá con Anselmo</h2>
      <p className="text-lg text-pretty text-muted-foreground">
        Contás tu caso una vez y Anselmo te arma un plan: qué opciones tenés para jubilarte, qué papeles juntar y a
        dónde ir. Sirve para empleados, autónomos, monotributistas, docentes, profesionales con caja y regímenes
        especiales.
      </p>
      <Button size="lg" className="h-14 w-full text-lg" nativeButton={false} render={<a href="/contratar" />}>
        Contratar a Anselmo
      </Button>
      <p className="text-sm text-muted-foreground">Beta gratuita. No pedimos tarjeta ni claves de Mi ANSES.</p>
    </div>
  )
}
