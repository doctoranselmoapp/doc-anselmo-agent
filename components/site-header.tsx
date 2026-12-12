import { Button } from '@/components/ui/button'
import { DrAnselmoMark } from '@/components/dr-anselmo-mark'

export function SiteHeader({ cta = { href: '/contratar', label: 'Contratar a Anselmo' } }: { cta?: { href: string; label: string } | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <a
          href="/"
          className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <DrAnselmoMark />
          <span className="text-base font-semibold tracking-tight">Dr Anselmo</span>
        </a>

        {cta ? (
          <Button size="sm" className="h-10 px-4 text-sm" nativeButton={false} render={<a href={cta.href} />}>
            {cta.label}
          </Button>
        ) : null}
      </div>
    </header>
  )
}
