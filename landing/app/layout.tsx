import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://dr-anselmo.vercel.app'),
  title: 'Dr Anselmo — ¿Ya te podés jubilar? | Orientación ANSES',
  description:
    'Orientación inicial y clara sobre jubilación en Argentina (Ley 24.241, PUAM, Tareas de Cuidado). Sin pedir tu clave, tu CUIL ni fotos de tu DNI.',
  openGraph: {
    title: 'Dr Anselmo — ¿Ya te podés jubilar?',
    description:
      'Orientación inicial en español claro basada en fuentes oficiales de ANSES. No es asesoramiento legal ni pide datos sensibles.',
    type: 'website',
    locale: 'es_AR',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'Dr Anselmo — ¿Ya te podés jubilar? Preguntale a Dr Anselmo.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dr Anselmo — ¿Ya te podés jubilar?',
    description:
      'Orientación inicial sobre jubilación en Argentina con fuentes oficiales de ANSES.',
    images: ['/og.png'],
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f7f3ea',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-AR" className={`${geistSans.variable} ${geistMono.variable} bg-background`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
