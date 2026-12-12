# Reporte de QA — Landing de Dr Anselmo (Issue #39)

Auditoría técnica, de accesibilidad y de consistencia legal/visual realizada sobre `landing/` el **2026-12-12** («romperla antes que los jueces»).

## Hallazgos corregidos en este PR

| Severidad | Archivo | Problema detectado | Corrección aplicada |
|---|---|---|---|
| **Alta (legal / privacidad)** | `landing/components/scroll-story.tsx` | El capítulo 3 decía *«Después me ocupo del trámite. Reviso Mi ANSES, armo la documentación...»*, contradiciendo la política de privacidad (Dr Anselmo nunca accede a Mi ANSES ni reemplaza el trámite oficial). | Reescrito con transparencia: *«Después te guío paso a paso. Te digo qué revisar en Mi ANSES, qué papeles juntar y qué alternativas vigentes tenés hoy.»* |
| **Alta (UX / clicks fantasma)** | `landing/components/scroll-story.tsx` | Los 3 `StoryChapter` superpuestos tenían `pointer-events-auto` aun cuando `opacity = 0`, permitiendo que el CTA invisible del capítulo 3 interceptara clics sobre el hero; además `RevealOnScroll` animaba `y` ignorando `prefers-reduced-motion`. | `pointerEvents` derivado dinámicamente de `opacity > 0.5` y `y = 0` cuando `reduceMotion` está activo. |
| **Media (branding / social)** | `landing/public/icon.svg`, `apple-icon.png`, `landing/app/layout.tsx` | El favicon seguía siendo el logo genérico de **Vercel v0** y faltaban metadatos `openGraph` y `twitter` (`og:image`) para compartir en WhatsApp / X / galería. | Reemplazados por los assets oficiales de `brand/` (`favicon.svg`, `favicon-32.png`, `apple-touch-icon-180.png`, `og.png`) y agregados `openGraph` + `twitter` completos en `layout.tsx`. |
| **Media (UX chat)** | `landing/components/chat-window.tsx` | Cuando `missingModel` era `true` sin `simulated`/`trialAccess`, se renderizaba un banner vacío; además no había ejemplos clickeables en 1 toque para personas mayores o jueces. | Agregado badge explícito para `missingModel` y 2 chips de ejemplo clickeables (*«Tengo 63 años, soy mujer y tengo 27 años de aportes...»* y consulta PUAM). |

## Evidencia verificada (`prove-it-works`)
- `pnpm --dir landing exec tsc --noEmit` → **0 errores**
- `pnpm --dir landing run build` → **Next.js 16.4.6 production build OK** (5/5 rutas)
- `pnpm --dir landing run test:badge` → **5/5 OK**
- Smoke HTTP en vivo contra `next start`: `GET /` devuelve HTTP 200 con `<meta property="og:image"`, aviso legal y `anses.gob.ar`; `POST /api/chat` responde HTTP 200 con header `X-Anselmo-Mode: simulated`.
