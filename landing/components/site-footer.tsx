export function SiteFooter() {
  return (
    <footer className="border-t border-border print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-10 text-sm text-muted-foreground md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <p className="font-medium text-foreground">Dr Anselmo</p>
          <p className="text-xs">
            Privacidad: nunca te pedimos Clave de la Seguridad Social, CUIL completo ni fotos de DNI.
          </p>
        </div>
        <div className="space-y-1.5 text-pretty md:max-w-lg md:text-right">
          <p>
            Dr Anselmo es un asistente de inteligencia artificial, no una persona. Te da una orientación inicial y arma
            tu plan, pero no hace trámites por vos. No es asesoramiento legal ni reemplaza a ANSES, a tu caja ni a un
            abogado previsional. Los requisitos y montos pueden cambiar: confirmalos siempre en{' '}
            <a
              href="https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              anses.gob.ar
            </a>
            .
          </p>
          <p className="text-xs">
            Para regímenes especiales (docentes, tareas insalubres), retiro por invalidez o juicios, consultá en ANSES
            (línea gratuita 130) o con un abogado previsional.
          </p>
          <p className="text-xs">Los ejemplos de esta página y las respuestas del modo demo están marcados como simulados.</p>
        </div>
      </div>
    </footer>
  )
}
