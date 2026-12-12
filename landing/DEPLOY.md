# Publicar la app

La app es un proyecto Next.js autocontenido en `landing/`. Se puede publicar desde un zip de esta carpeta (sin `node_modules`, `.next` ni `.env*`).

| Paso | Comando |
| --- | --- |
| Instalar | `pnpm install --frozen-lockfile` (pnpm@12.3.4, Node 22) |
| Build | `pnpm build` (genera el índice de `knowledge/` y corre `next build`) |
| Start | `pnpm start` (usa `PORT` si está definido) |

## Variables de entorno

| Variable | Valor |
| --- | --- |
| `GROQ_API_KEY` | clave de Groq (secreta). Sin clave la app queda en modo demo, con respuestas rotuladas como simuladas. |
| `GROQ_MODEL_ID` | opcional, default `openai/gpt-oss-120b` |
| `GROQ_FALLBACK_MODEL_ID` | opcional, default `openai/gpt-oss-20b` |
| `LLM_PROVIDER` | opcional: `groq`, `nebius` o `demo` |
| `PAYMENTS_PROVIDER` | opcional, default `none` (beta gratuita) |

Nebius: `LLM_PROVIDER=nebius`, `NEBIUS_API_KEY`, `NEBIUS_MODEL_ID`. Stripe: `PAYMENTS_PROVIDER=stripe`, `STRIPE_SECRET_KEY`, `ACCESS_PRICE_CENTS`, `ACCESS_PRICE_CURRENCY`.

## Prueba después de publicar

1. Abrí `/` y tocá **Contratar a Anselmo**.
2. Completá edad y sexo en `/contratar/perfil`.
3. Preguntá algo en `/consulta`. Debajo de la respuesta tienen que aparecer el badge `Groq | openai/gpt-oss-120b | … ms | … tok/s` y las fuentes.
