# Deploy en Vercel

## Proyecto

| Ajuste | Valor |
| --- | --- |
| Repositorio | `doctoranselmoapp/doc-anselmo-agent` |
| Root Directory | `landing` |
| Framework Preset | Next.js |
| Install Command | `pnpm install --frozen-lockfile` |
| Build Command | `pnpm build` (corre `tsx scripts/build-knowledge-index.ts && next build`) |
| Output Directory | default (`.next`) |
| Node.js | 22.x |

pnpm se toma de `packageManager` en `package.json` (`pnpm@12.3.4`). El índice de la base de conocimiento se genera en cada build desde `landing/knowledge/_index.json`, así que un cambio en `landing/knowledge/` solo necesita un redeploy.

## Variables de entorno (Production y Preview)

Mínimo para tener el chat con IA:

| Variable | Valor |
| --- | --- |
| `GROQ_API_KEY` | clave de Groq (secreta) |

Opcionales:

| Variable | Valor sugerido |
| --- | --- |
| `LLM_PROVIDER` | sin definir (auto) o `groq` |
| `GROQ_MODEL_ID` | `openai/gpt-oss-120b` (default) |
| `GROQ_FALLBACK_MODEL_ID` | `openai/gpt-oss-20b` (default) |
| `GROQ_BASE_URL` | `https://api.groq.com/openai/v1` (default) |
| `PAYMENTS_PROVIDER` | `none` (default, beta gratuita) |

Para usar Nebius en lugar de Groq: `LLM_PROVIDER=nebius`, `NEBIUS_API_KEY`, `NEBIUS_MODEL_ID` (y `NEBIUS_BASE_URL` si no es Token Factory).

Para cobrar con Stripe: `PAYMENTS_PROVIDER=stripe`, `STRIPE_SECRET_KEY`, `ACCESS_PRICE_CENTS` y `ACCESS_PRICE_CURRENCY`.

Sin `GROQ_API_KEY` ni Nebius, la app funciona igual en **modo demo**: respuestas armadas con el motor de reglas, rotuladas como simuladas.

## Después del deploy

1. Abrí `/`, tocá **Contratar a Anselmo**, completá edad y sexo en `/contratar/perfil` y hacé una pregunta en `/consulta`.
2. Debajo de la respuesta tiene que aparecer el badge `Groq | openai/gpt-oss-120b | … ms | … tok/s` y la lista de fuentes.
3. La ruta `/api/chat` tiene `maxDuration = 60` segundos.
