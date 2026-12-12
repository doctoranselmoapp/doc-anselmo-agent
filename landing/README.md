# Landing de Dr Anselmo

Landing page de **Dr Anselmo** generada con v0 (Next.js). Vive en `landing/` para no mezclarse con el agente Python de la raíz.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui (Base UI), Motion, Sonner, Vaul
- AI SDK (`ai`, `@ai-sdk/react`) para el chat
- Stripe Checkout para desbloquear el chat
- Gestor de paquetes: **pnpm** (`pnpm-lock.yaml`, `packageManager: pnpm@12.3.4`)

## Correr en local

```bash
cd landing
pnpm install --frozen-lockfile
cp .env.example .env.local   # completá los valores
pnpm dev                     # http://localhost:3000
```

Build de producción:

```bash
pnpm build
pnpm start
```

## Variables de entorno

| Variable | Para qué |
| --- | --- |
| `STRIPE_SECRET_KEY` | Crear y verificar las sesiones de Stripe Checkout (`/api/checkout`, `/?session_id=...`). Sin ella, el pago falla. |
| `AI_GATEWAY_API_KEY` | El chat (`/api/chat`) llama al modelo `anthropic/claude-sonnet-4.6` a través de Vercel AI Gateway. En Vercel puede autenticarse con OIDC en su lugar. |

Nunca subas `.env.local` ni claves reales al repo.

## Deploy en Vercel

1. Importá el repo `doctoranselmoapp/doc-anselmo-agent` en Vercel.
2. **Root Directory: `landing`**.
3. Framework preset: Next.js. Install command: `pnpm install --frozen-lockfile` (Vercel detecta pnpm por el lockfile). Build command: `pnpm build` (o el default).
4. Cargá `STRIPE_SECRET_KEY` y `AI_GATEWAY_API_KEY` en Environment Variables.

## Notas

- Sin pago, la home muestra la sección de pago (US$ 19). El chat solo aparece con un `session_id` de Stripe pagado.
- `next.config.mjs` trae `typescript.ignoreBuildErrors: true` (default de v0). Igual se verificó `tsc --noEmit` sin errores.
