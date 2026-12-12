# Dr Anselmo · Beta gratuita

![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3)
![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1)

Orientación previsional independiente en Argentina. Dr Anselmo ayuda a organizar una historia laboral incompleta, separar aportes declarados de posibles reconocimientos y preparar una carpeta para consultar con ANSES, una caja o un profesional. No hace trámites, no accede a sistemas personales y no determina derechos.

**Merry Shipmas 2026 · fetch-hired.** El agente se llama Dr Anselmo. La dirección pública, el registro en Agentverse y la prueba dentro de ASI:One están pendientes. Las etiquetas identifican la categoría del desafío. [Adaptador y requisitos oficiales](docs/FETCH.md) · [Guion](docs/DEMO.md) · [Revisión previsional](docs/REVISION-PREVISIONAL.md)

## Probar desde la raíz

Usá [Node.js](https://nodejs.org/) 24, Corepack y [pnpm](https://pnpm.io/) 12.3.4. El modo local no requiere credenciales.

```sh
export COREPACK_HOME=$HOME/.corepack-home
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Abrí [la portada local](http://localhost:3000). Podés elegir un ejemplo simulado, ir directo a `/contratar/perfil` o preguntar sin perfil en `/consulta#chat`. La ruta histórica `/contratar` redirige al formulario. Todo el recorrido web corre en el mismo Next.js.

```sh
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Los tres comandos regeneran el índice y el catálogo de fuentes. Las pruebas de chat usan respuestas locales y transporte simulado. Para arrancar el build con firma de sesión, leé [DEPLOY.md](DEPLOY.md).

## Cómo se prepara la carpeta

- Next.js App Router, TypeScript estricto, React y Tailwind. Tipografía local, retrato WebP, navegación por teclado, aumento de letra y estilos A4.
- `lib/profile.ts` normaliza al titular y separa el rol de quien consulta. `lib/rules/` calcula la diferencia inicial, la compensación por edad y los escenarios condicionales. `lib/plan.ts` prepara pasos, documentación, preguntas, referencias y texto para imprimir o copiar. Funciona en el navegador sin esperar al chat.
- `knowledge/` contiene fichas Markdown. MiniSearch usa los encabezados y las fuentes de cada sección. Las fechas de las fichas no representan una validación en vivo. [Criterios de indexación](knowledge/README.md).
- `app/api/chat/route.ts` usa AI SDK, las herramientas de cálculo y búsqueda, y el contexto normalizado. Se valida el texto del modelo antes de liberar los fragmentos del stream. Esto demora el primer texto visible. Las cantidades se componen desde código. Si hay cifras en la prosa o el modelo falla, se ofrece el respaldo determinístico. El modo sin proveedor rotula las respuestas como simuladas.
- La telemetría de respuestas del proveedor muestra modelo, latencia y rendimiento según los tokens informados. Se conserva la integración Nebius derivada de [shipmas-starter](https://github.com/nerdconf/shipmas-starter) con su [licencia](lib/nebius-open/LICENSE-shipmas-starter).
- El adaptador independiente en `agent/` comparte el motor y el buscador mediante entrada y salida JSON, sin abrir el chat web a otros orígenes.

## Datos y límites

El perfil real usa `anselmo:perfil:v1` en el navegador. Si no se puede escribir, la app intenta conservarlo en memoria durante la navegación interna. Copiá la carpeta antes de salir. El chat, el estado de las casillas, el borrador y los cambios de simulación son temporales. El ejemplo no sobrescribe el perfil guardado. Nueva conversación conserva el perfil. Empezar otro caso o borrar datos pide confirmación y descarta el caso anterior. La cookie de seguridad sigue su propio ciclo de vida.

Solo al enviar al chat se procesan el perfil disponible y los mensajes en el servidor y, si se usa IA, en el proveedor configurado. No escribas identificadores ni datos sensibles. La aplicación no guarda expedientes en una base central. Las copias, los PDF y los datos ya enviados a terceros quedan fuera del borrado local.
