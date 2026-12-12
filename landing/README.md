# Landing de Dr Anselmo

Landing page de **Dr Anselmo** generada con v0 (Next.js). Vive en `landing/` para no mezclarse con el agente Python de la raíz.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui (Base UI), Motion, Sonner, Vaul
- AI SDK (`ai`, `@ai-sdk/react`, `@ai-sdk/openai-compatible`) para el chat
- Modelo: **Nebius Token Factory** (API compatible con OpenAI), modelos open weight
- Pagos enchufables (`lib/payments/`), apagados por defecto. Stripe queda disponible como opción.
- Gestor de paquetes: **pnpm** (`pnpm-lock.yaml`, `packageManager: pnpm@12.3.4`)

## Correr en local

```bash
cd landing
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev                     # http://localhost:3000
```

Build de producción:

```bash
pnpm build
pnpm start
```

### Sin clave de Nebius (modo demo)

Si `NEBIUS_API_KEY` está vacía, el chat igual funciona: responde con una respuesta fija de demostración, rotulada `[Respuesta simulada: modo demo sin NEBIUS_API_KEY]`, y muestra el aviso "Modo demo: respuestas simuladas". No llama a ningún modelo.

### Con clave de Nebius

Poné tu clave en `.env.local`:

```bash
NEBIUS_API_KEY=...
```

El chat llama a Nebius Token Factory en `https://api.tokenfactory.nebius.com/v1/` con el modelo `Qwen/Qwen3-30B-A3B-Instruct-2507` (default). Si Nebius devuelve un error, el chat muestra un aviso que dice qué revisar.

### Cambiar el modelo (por ejemplo, al fine-tuneado)

Solo cambiá `NEBIUS_MODEL`:

```bash
NEBIUS_MODEL=<id del modelo fine-tuneado o del endpoint dedicado>
```

Otros modelos open weight del catálogo de Token Factory: `openai/gpt-oss-120b`, `google/gemma-3-27b-it`. Si el modelo está en un endpoint con otra URL, cambiá también `NEBIUS_BASE_URL`.

## Pagos

`PAYMENTS_PROVIDER=none` (default): el chat está disponible sin pagar y muestra "Acceso de prueba gratis". No hace falta `STRIPE_SECRET_KEY`.

`PAYMENTS_PROVIDER=stripe`: vuelve el cobro con Stripe Checkout (US$ 19) y hace falta `STRIPE_SECRET_KEY`.

Para sumar otro proveedor (por ejemplo Mercado Pago), implementá la interfaz `PaymentsProvider` de `lib/payments/index.ts` y registralo en `getPaymentsProvider()`.

## Variables de entorno

| Variable | Default | Para qué |
| --- | --- | --- |
| `NEBIUS_API_KEY` | (vacía) | Clave de Nebius Token Factory. Vacía = modo demo simulado. |
| `NEBIUS_BASE_URL` | `https://api.tokenfactory.nebius.com/v1/` | URL base de la API compatible con OpenAI. |
| `NEBIUS_MODEL` | `Qwen/Qwen3-30B-A3B-Instruct-2507` | Id del modelo. Cambialo para usar el fine-tuneado. |
| `PAYMENTS_PROVIDER` | `none` | `none` (chat libre) o `stripe`. |
| `STRIPE_SECRET_KEY` | (vacía) | Solo si `PAYMENTS_PROVIDER=stripe`. |

Nunca subas `.env.local` ni claves reales al repo.

## Deploy en Vercel

1. Importá el repo `doctoranselmoapp/doc-anselmo-agent` en Vercel.
2. **Root Directory: `landing`**.
3. Framework preset: Next.js. Install command: `pnpm install --frozen-lockfile` (Vercel detecta pnpm por el lockfile). Build command: `pnpm build` (o el default).
4. Environment Variables: `NEBIUS_API_KEY` (y, si querés, `NEBIUS_MODEL` / `NEBIUS_BASE_URL`). Dejá `PAYMENTS_PROVIDER` sin definir o en `none` hasta habilitar los pagos.
