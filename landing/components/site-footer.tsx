export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-10 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p className="font-medium text-foreground">Dr Anselmo</p>
        <p className="text-pretty md:max-w-md md:text-right">
          Anselmo es un asistente de IA con apariencia humana. No reemplaza el trámite oficial en ANSES ni el
          asesoramiento legal.
        </p>
      </div>
    </footer>
  )
}
