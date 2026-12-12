import Image from 'next/image'
import type { ReactNode } from 'react'

export function AnselmoMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-end gap-3">
      <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-secondary">
        <Image src="/images/dr-anselmo.png" alt="" fill sizes="40px" className="object-cover object-top" />
      </span>
      <div className="flex max-w-xs flex-col gap-1">
        <span className="text-xs font-medium text-foreground/70">Anselmo</span>
        <p className="rounded-2xl rounded-bl-sm bg-card px-4 py-3 text-base leading-relaxed text-card-foreground shadow-sm">
          {children}
        </p>
      </div>
    </div>
  )
}

export function UserMessage({ children }: { children: ReactNode }) {
  return (
    <p className="ml-auto max-w-xs rounded-2xl rounded-br-sm bg-foreground px-4 py-3 text-base leading-relaxed text-background shadow-sm">
      {children}
    </p>
  )
}
