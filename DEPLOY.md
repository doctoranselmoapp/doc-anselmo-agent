# Ejecución de producción

Serví la raíz como una sola aplicación Next.js con Node 24 y pnpm 12.3.4. Instalá también las dependencias de desarrollo para generar los índices y compilar.

```sh
export COREPACK_HOME=$HOME/.corepack-home
corepack pnpm install --frozen-lockfile
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm start
```

Para una prueba local de producción sin proveedor, antes de arrancar configurá la firma efímera y el origen de prueba en la terminal.

```sh
export ANSELMO_BOOTSTRAP_SECRET="$(openssl rand -hex 32)"
export ANSELMO_PUBLIC_URL=http://localhost:3000
export LLM_PROVIDER=demo
```

En un entorno público usá HTTPS, secretos estables del servidor y un proxy que preserve las cookies, el origen y el stream. Limpiá cabeceras de IP no confiables en el proxy. El origen de producción permitido sigue siendo `https://dr-anselmo.apps.grok.bot`. No publiques secretos con prefijo NEXT_PUBLIC ni guardes cuerpos de consultas en logs.

| Variable | Uso |
| --- | --- |
| PORT | Puerto de Next.js, por defecto 3000 |
| ANSELMO_BOOTSTRAP_SECRET | Secreto de al menos 32 caracteres, compartido por las instancias. Si falta en producción existe derivación a partir de GROQ_API_KEY de longitud suficiente. Sin firma disponible, bootstrap devuelve 503. |
| ANSELMO_PUBLIC_URL | Origen adicional controlado por el operador, solo si se necesita |
| LLM_PROVIDER | demo, groq o nebius. Por defecto se usa Groq si tiene clave, luego Nebius configurado y en última instancia demo. |
| GROQ_API_KEY, GROQ_BASE_URL | Secreto del servidor y URL opcional compatible. Predeterminada https://api.groq.com/openai/v1 |
| GROQ_MODEL_ID, GROQ_FALLBACK_MODEL_ID | openai/gpt-oss-120b y openai/gpt-oss-20b |
| NEBIUS_API_KEY, NEBIUS_MODEL_ID, NEBIUS_BASE_URL | Clave, modelo y URL opcional de Nebius Token Factory |
| MP_ACCESS_TOKEN | Access Token de producción de Mercado Pago (Checkout Pro). Si falta, el botón de pago muestra "próximamente" y las rutas de pago devuelven 503. Nunca con prefijo NEXT_PUBLIC. |
| MP_WEBHOOK_SECRET | Opcional. Clave secreta de Webhooks del panel de Mercado Pago; si existe, se valida la cabecera x-signature. |
| ANSELMO_PAYMENTS_SECRET | Opcional, 32+ caracteres. Firma la cookie del pase pago. Si falta, se deriva del secreto de bootstrap; si cambia, los pases emitidos dejan de valer (se recuperan con el número de operación). |

## Prueba funcional

1. Verificá la portada, el formulario y un ejemplo en `/consulta`. Llegar a la carpeta no requiere IA.
2. Al enviar una pregunta comprobá GET de sesión, GET de bootstrap y POST de chat. Revisá el aviso de simulación o la telemetría del proveedor real. No copies tokens ni cookies.
3. Comprobá que los límites se mantengan. Por instancia hay 4 POST por minuto y 3 solicitudes por ruta de sesión o bootstrap cada 5 minutos por clave de límite. El cupo de IA es 6 por día por clave y 24 arranques globales por minuto. Los contadores en memoria se reinician al reiniciar el proceso.
4. Revisá los encabezados de seguridad, el tratamiento de 403, 429 y 503 y la impresión A4. No desactives las guardas para probar.
5. El adaptador Python es opcional e independiente. [Instrucciones y pasos externos pendientes](docs/FETCH.md).

## Cobros con Mercado Pago

- Precio y duración del acceso: `lib/pagos/config.ts` (`PRECIO_INFORME_ARS`, `PASE_DIAS`, `PASE_LLM_POR_DIA`).
- Flujo: `/informe` o la carpeta → `POST /api/pagos/checkout` crea la preferencia → Checkout Pro → vuelve a `/pago/resultado?payment_id=…` → `POST /api/pagos/confirmar` consulta el pago en la API de Mercado Pago y deja la cookie firmada `anselmo_pase`.
- No hay base de datos: quien paga en otro dispositivo recupera el acceso con el número de operación en `/pago/resultado`.
- Webhook: configurá en el panel de Mercado Pago `https://dr-anselmo.apps.grok.bot/api/pagos/webhook` (evento Pagos). Solo verifica y registra; el desbloqueo no depende de él.
