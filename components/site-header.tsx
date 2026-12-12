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
          {path === '/' ? (
            <>
              <a className="desktop" href="#como">
                Cómo funciona
              </a>
              <a className="desktop" href="#preguntas">
                Preguntas frecuentes
              </a>
            </>
          ) : (
            <span className="tag">Beta gratuita</span>
          )}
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
            <Link href="/consulta#chat" aria-label="Hablar con Anselmo" className="btn outline compact">
              <MessageCircle size={21} />
              Hablar con Anselmo
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
