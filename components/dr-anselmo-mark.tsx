import { cn } from '@/lib/utils'

export function DrAnselmoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background',
        className,
      )}
    >
      <span className="absolute inset-[3px] rounded-full border border-gold" />
      <span className="relative text-[11px] leading-none font-semibold tracking-[-0.08em]">DA</span>
    </span>
  )
}
