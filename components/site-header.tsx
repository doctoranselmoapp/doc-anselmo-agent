'use client'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { leer, guardar } from '@/lib/storage'
import { DrAnselmoMark } from './dr-anselmo-mark'

export function SiteHeader() {
  const [large, setLarge] = useState(false)
  const path = usePathname()
  function aplicar(value: boolean) {
    document.documentElement.classList.toggle('grande', value)
    setLarge(value)
  }
  useEffect(() => {
    aplicar(leer('anselmo:letra') === 'grande')
  }, [])
  return (
    <header>
      <div className="wrap topbar">
        <Link className="brand" href="/">
          <DrAnselmoMark /> Dr Anselmo
        </Link>
        <nav aria-label="Principal">
          <Link className="desktop" href="/jubilacion">Guías jubilatorias</Link>
          <button
            className="letter"
            aria-label="Letra grande"
            title="Letra grande"
            aria-pressed={large}
            onClick={() => {
              aplicar(!large)
              guardar('anselmo:letra', large ? 'normal' : 'grande')
            }}
          >
            A<span>A</span>
          </button>
          {path !== '/consulta' && (
            <Link href="/consulta#chat" aria-label="Abrir chat" className="btn outline compact">
              <MessageCircle size={21} />
              Abrir chat
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
