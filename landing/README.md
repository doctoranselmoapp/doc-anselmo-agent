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

Si `NEBIUS_API_KEY` está vacía, el chat igual funciona: responde con una respuesta fija de demostración, rotulada `[Respuesta simulada: modo demo sin NEBIUS_API_KEY]`, y muestra el aviso **"Modo demo: sin llamada a Nebius"**. No llama a ningún modelo y **no muestra el badge de telemetría** (no hay números inventados).

### Con Nebius

Poné en `.env.local` la clave y el id de un modelo activo:

```bash
NEBIUS_API_KEY=...
NEBIUS_MODEL_ID=Qwen/Qwen3-30B-A3B-Instruct-2507
```

El chat llama a Nebius Token Factory en `https://api.tokenfactory.nebius.com/v1` y muestra debajo de cada respuesta el badge con el modelo, la latencia y los tokens por segundo reales. Si Nebius devuelve un error, el chat muestra un aviso que dice qué revisar. Si hay clave pero falta `NEBIUS_MODEL_ID`, el chat avisa que falta configurarlo y no llama a Nebius.

### Cambiar el modelo (por ejemplo, al fine-tuneado)

Solo cambiá `NEBIUS_MODEL_ID`:

```bash
NEBIUS_MODEL_ID=<id del modelo fine-tuneado o del endpoint dedicado>
```

Otros modelos open weight del catálogo de Token Factory: `openai/gpt-oss-120b`, `google/gemma-3-27b-it`. Si el modelo está en un endpoint con otra URL, cambiá también `NEBIUS_BASE_URL`. `NEBIUS_MODEL` se acepta solo como fallback legacy.

## Desafío Nebius ("Run it on open models")

| Requisito | Dónde se cumple |
| --- | --- |
| El cliente apunta a `https://api.tokenfactory.nebius.com/v1` en un camino activo de cara al usuario | `lib/nebius-open/nebius.ts` (`NEBIUS_DEFAULT_BASE_URL`, leído por `NEBIUS_BASE_URL`). Lo usa `lib/nebius.ts`, que crea el provider `@ai-sdk/openai-compatible` para `app/api/chat/route.ts`, el endpoint que usa el chat de la home. |
| El modelo activo se carga desde `NEBIUS_MODEL_ID` | `getNebiusModelId()` en `lib/nebius-open/nebius.ts`: lee `NEBIUS_MODEL_ID` (`NEBIUS_MODEL` solo como fallback legacy). No hay modelo hardcodeado; si falta, no se llama a Nebius. |
| Badge visible con modelo, `latencyMs` y tok/s reales | `app/api/chat/route.ts` mide la latencia (inicio del request → fin), el tiempo al primer token y toma `usage.outputTokens` y el `model` de la respuesta de Nebius. Manda `{ provider, model, latencyMs, completionTokens, tokensPerSec, ttftMs }` como metadata del mensaje. `components/chat-window.tsx` renderiza `<NebiusModelBadge>` debajo de cada respuesta del asistente. |
| Componentes del starter oficial | `components/NebiusModelBadge.tsx` y `lib/nebius-open/badge-helper.ts`, adaptados de [nerdconf/shipmas-starter](https://github.com/nerdconf/shipmas-starter) `nebius-open/ts` (licencia MIT, copia en `lib/nebius-open/LICENSE-shipmas-starter`). Formato: `Nebius Token Factory \| <model-id> \| <latency> ms \| <tok/s> tok/s`. |
| Modo demo sin datos falsos | Sin `NEBIUS_API_KEY` no se genera telemetría y solo se muestra "Modo demo: sin llamada a Nebius". |

Cálculo de tok/s: `completion_tokens` devueltos por Nebius / tiempo de generación (desde el primer token hasta el final). Si Nebius no devuelve usage, el badge omite los tok/s.

### Smoke test en vivo

```bash
NEBIUS_API_KEY=... NEBIUS_MODEL_ID=... pnpm smoke:nebius
```

Hace una llamada real a `/chat/completions` e imprime el modelo (configurado y el de la respuesta), la latencia, los completion tokens y el texto del badge. Nunca imprime la clave.

### Test del badge

```bash
pnpm test:badge
```

Tests unitarios de `NebiusModelBadge`, del formato del badge y de la lectura de `NEBIUS_MODEL_ID`. Usan telemetría mockeada solo dentro del test.

## Pagos

`PAYMENTS_PROVIDER=none` (default): el chat está disponible sin pagar y muestra "Acceso de prueba gratis". No hace falta `STRIPE_SECRET_KEY`.

`PAYMENTS_PROVIDER=stripe`: vuelve el cobro con Stripe Checkout (US$ 19) y hace falta `STRIPE_SECRET_KEY`.

Para sumar otro proveedor (por ejemplo Mercado Pago), implementá la interfaz `PaymentsProvider` de `lib/payments/index.ts` y registralo en `getPaymentsProvider()`.

## Variables de entorno

| Variable | Default | Para qué |
| --- | --- | --- |
| `NEBIUS_API_KEY` | (vacía) | Clave de Nebius Token Factory. Vacía = modo demo simulado. |
| `NEBIUS_BASE_URL` | `https://api.tokenfactory.nebius.com/v1` | URL base de la API compatible con OpenAI. |
| `NEBIUS_MODEL_ID` | (vacía, obligatoria para llamar a Nebius) | Id del modelo activo. Cambialo para usar el fine-tuneado. |
| `NEBIUS_MODEL` | (vacía) | Fallback legacy de `NEBIUS_MODEL_ID`. |
| `PAYMENTS_PROVIDER` | `none` | `none` (chat libre) o `stripe`. |
| `STRIPE_SECRET_KEY` | (vacía) | Solo si `PAYMENTS_PROVIDER=stripe`. |

Nunca subas `.env.local` ni claves reales al repo.

## Deploy en Vercel

1. Importá el repo `doctoranselmoapp/doc-anselmo-agent` en Vercel.
2. **Root Directory: `landing`**.
3. Framework preset: Next.js. Install command: `pnpm install --frozen-lockfile` (Vercel detecta pnpm por el lockfile). Build command: `pnpm build` (o el default).
4. Environment Variables: `NEBIUS_API_KEY` y `NEBIUS_MODEL_ID` (y `NEBIUS_BASE_URL` si hace falta). Dejá `PAYMENTS_PROVIDER` sin definir o en `none` hasta habilitar los pagos.
