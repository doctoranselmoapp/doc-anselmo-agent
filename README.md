# Dr Anselmo: la app

Producto web de **Dr Anselmo**, un agente de IA especialista en jubilaciones en Argentina. Vive en `landing/`, separado del agente Python de la raíz.

Recorrido: landing → **Contratar a Anselmo** (`/contratar`, beta gratuita) → datos del caso (`/contratar/perfil`) → chat especialista (`/consulta`).

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript, Tailwind CSS 4 + shadcn/ui (Base UI), Motion
- AI SDK 7 (`ai`, `@ai-sdk/react`, `@ai-sdk/openai-compatible`) con tool calling
- Modelo por defecto: **Groq** (free tier, open weight) `openai/gpt-oss-120b`, con fallback `openai/gpt-oss-20b`. Nebius Token Factory sigue disponible.
- Búsqueda en la base de conocimiento con **MiniSearch** (léxica, sin embeddings, con normalización de acentos)
- Motor de reglas determinístico en TypeScript (`lib/rules/`)
- Pagos enchufables (`lib/payments/`), apagados por defecto
- pnpm (`packageManager: pnpm@12.3.4`)

## Correr en local

```bash
cd landing
pnpm install --frozen-lockfile
cp .env.example .env.local   # completá GROQ_API_KEY (o dejala vacía para el modo demo)
pnpm dev                     # http://localhost:3000
```

Producción local: `pnpm build && pnpm start`. Otros comandos: `pnpm test` (motor de reglas, búsqueda y badge), `pnpm typecheck`, `pnpm knowledge:index`.

## Cómo responde Anselmo

1. **Perfil**: lo que la persona carga en `/contratar/perfil` (edad, sexo registrado, provincia, aportes, actividades, hijos, objetivos) se guarda solo en `localStorage` y viaja con cada consulta. No hay base de datos.
2. **Motor de reglas** (`lib/rules/engine.ts`): régimen general de la Ley 24.241 (60 mujeres / 65 varones, 30 años de aportes, 2 años de edad excedente compensan 1 de aportes), tareas de cuidado, moratoria vigente (solo Ley 24.476; la 27.705 cerró el 23/03/2025), PUAM y regímenes especiales. Montos de la Res. ANSES 327/2026 (diciembre de 2026). Avisa cuando rige una caja provincial o profesional.
3. **Base de conocimiento** (`knowledge/*.md`, frontmatter `id, titulo, ambito, aplica_a, provincias, fuentes, verificado, confianza`): `scripts/build-knowledge-index.ts` lee `knowledge/_index.json` (lista de archivos), parte cada archivo por H2/H3 y genera `lib/knowledge/generated/knowledge-index.json` (gitignored, se regenera en cada `pnpm build`). Funciona con cero archivos.
4. **Chat** (`app/api/chat/route.ts`): inyecta del lado del servidor el perfil, el resultado del motor y los fragmentos más relevantes (así funciona aunque el modelo no use herramientas). Además expone las herramientas `evaluarRequisitosGenerales` y `buscarConocimiento`. Si el modelo falla antes de responder, reintenta sin herramientas y después con el modelo de fallback. Ante un 429 muestra un aviso amable.
5. **Respuesta**: plan de acción numerado, opciones, papeles, errores comunes y cuándo ver a un abogado previsionalista, con las fuentes como links debajo de cada respuesta. Se puede copiar o imprimir.

Sin clave de IA (modo demo), la respuesta se arma con el motor de reglas y la base de conocimiento, rotulada **"Respuesta simulada (modo demo)"**, sin badge ni números de telemetría.

## Badge de modelo en vivo

Debajo de cada respuesta real: `Groq | openai/gpt-oss-120b | 2593 ms | 473.6 tok/s` (o `Nebius Token Factory | ...` con `<NebiusModelBadge>`). Latencia = inicio del request → fin. tok/s = `usage.outputTokens` devueltos por el proveedor / tiempo desde el primer token. El modelo es el que devuelve la respuesta. Componentes: `components/ModelBadge.tsx`, `lib/llm/telemetry.ts`.

## Desafío Nebius ("Run it on open models")

El camino Nebius sigue intacto: `LLM_PROVIDER=nebius` + `NEBIUS_API_KEY` + `NEBIUS_MODEL_ID` (base `https://api.tokenfactory.nebius.com/v1`, `lib/nebius-open/nebius.ts`). El badge usa `components/NebiusModelBadge.tsx` y `lib/nebius-open/badge-helper.ts`, adaptados de [nerdconf/shipmas-starter](https://github.com/nerdconf/shipmas-starter) `nebius-open/ts` (MIT, ver `lib/nebius-open/LICENSE-shipmas-starter`). Smoke test: `NEBIUS_API_KEY=... NEBIUS_MODEL_ID=... pnpm smoke:nebius`.

## Pagos

`PAYMENTS_PROVIDER=none` (default): beta gratuita, sin precio. `PAYMENTS_PROVIDER=stripe`: Stripe Checkout con `STRIPE_SECRET_KEY`, `ACCESS_PRICE_CENTS` y `ACCESS_PRICE_CURRENCY` (sin precio configurado no se cobra ni se muestra nada). Para sumar otro proveedor, implementá `PaymentsProvider` en `lib/payments/index.ts`.

## Variables de entorno

| Variable | Default | Para qué |
| --- | --- | --- |
| `LLM_PROVIDER` | auto | `groq`, `nebius` o `demo`. Auto: groq si hay `GROQ_API_KEY`, nebius si hay clave + modelo, si no demo. |
| `GROQ_API_KEY` | (vacía) | Clave de Groq (free tier). |
| `GROQ_BASE_URL` | `https://api.groq.com/openai/v1` | URL base compatible con OpenAI. |
| `GROQ_MODEL_ID` | `openai/gpt-oss-120b` | Modelo principal. |
| `GROQ_FALLBACK_MODEL_ID` | `openai/gpt-oss-20b` | Fallback (vacío = sin fallback). |
| `NEBIUS_API_KEY` / `NEBIUS_BASE_URL` / `NEBIUS_MODEL_ID` | vacía / Token Factory / vacía | Camino Nebius. |
| `PAYMENTS_PROVIDER` | `none` | `none` o `stripe`. |
| `STRIPE_SECRET_KEY`, `ACCESS_PRICE_CENTS`, `ACCESS_PRICE_CURRENCY` | (vacías) | Solo con Stripe. |

Nunca subas `.env.local` ni claves reales al repo. Publicación: ver [DEPLOY.md](./DEPLOY.md).

## Límites conocidos

- Free tier de Groq para `openai/gpt-oss-120b`: 30 pedidos/min, 1.000/día, **8.000 tokens/min**. Cada consulta usa unos 4.000 a 6.000 tokens, así que con más de una consulta por minuto entra el fallback `openai/gpt-oss-20b` (tiene su propio cupo) y, si también se agota, el chat pide esperar un minuto.
- El motor solo calcula el régimen general de ANSES; los regímenes especiales y las cajas provinciales y profesionales se explican con la base de conocimiento y se derivan a la caja.
- Las reglas y la base de conocimiento fueron verificadas por agentes contra fuentes oficiales, no por un abogado previsionalista.
