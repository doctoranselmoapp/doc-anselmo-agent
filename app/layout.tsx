import type { Metadata, Viewport } from 'next'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Dr Anselmo | Orientación previsional en Argentina',
  description: 'Revisá tus aportes y prepará tu carpeta previsional con una orientación independiente y gratuita.',
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'es_AR', title: 'Dr Anselmo | ¿Ya me puedo jubilar?', description: SITE_DESCRIPTION },
  twitter: { card: 'summary_large_image', title: 'Dr Anselmo | ¿Ya me puedo jubilar?', description: SITE_DESCRIPTION },
  icons: { icon: '/icon.svg' },
}
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#faf8f2' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <a href="#contenido" className="skip">
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  )
}
