# Dr Anselmo en Fetch.ai

El agente anterior pertenece a otro repositorio y no se reutilizó. Este adaptador usa [uAgents](https://github.com/fetchai/uAgents) y el [Agent Chat Protocol oficial](https://innovationlab.fetch.ai/resources/docs/asione/tutorials/agent-chat-protocol). La conversación textual implementa el recorrido completo sin depender de la web. No se registró ni se comprobó disponibilidad pública.

## Prueba local sin red de agentes

Desde la raíz, con Node 24, Corepack y [Python](https://www.python.org/) 3.11.

```sh
export COREPACK_HOME=$HOME/.corepack-home
corepack pnpm install --frozen-lockfile
corepack pnpm knowledge:index
python3.11 -m venv .venv
.venv/bin/python -m pip install -r agent/requirements.txt
.venv/bin/python -m unittest discover -s agent -v
.venv/bin/python agent/main.py
```

Para el caso simulado de cuidados escribí `ejemplo cuidados`, `comparar 24`, `buscar tareas de cuidado`, `documentación`, `carpeta` y `borrador`, un mensaje por vez. Usá `borrar` antes de `ejemplo docente` o `ejemplo cajas`. Para probar la recopilación progresiva empezá con `hola`. Podés responder `omitir`, rectificar con `corregir` seguido del dato con su unidad o pedir `carpeta` aunque falten datos. `salir` cierra la terminal.

- `agent/main.py` acusa recibo de ChatMessage con el identificador original. Distingue remitente y sesión. Descarta el estado al recibir el inicio o cierre de sesión, al borrar o después de 15 minutos de inactividad. Hasta 256 sesiones, 2000 caracteres por entrada y cuatro procesos concurrentes. No persiste el historial.
- `agent/bridge.ts` procesa un turno por stdin, devuelve JSON y termina. Usa el mismo perfil, reglas, catálogo, exportador y MiniSearch que la aplicación. No expone una API pública. El análisis de texto es heurístico. Usá respuestas breves y confirmá los datos de la carpeta.
- `AGENT_CARDS=1` agrega la selección de rol mediante los esquemas interactivos del SDK. Siempre hay una pregunta textual. La representación visual en ASI:One queda pendiente.
- `AGENT_EXPLICAR_IA=1` permite explicar la ficha pública recuperada con el proveedor de [la aplicación](../DEPLOY.md). Desactivado de fábrica. Envía solo el fragmento del corpus, sin conversación ni perfil. Si falla, se conserva la ficha. No se hicieron llamadas con credenciales.
- En red, los mensajes también pasan por la plataforma externa. El borrado local no elimina copias externas. Usá datos simulados para validar la integración.

## Pasos pendientes para el desafío

Según el [Hackpack Merry Shipmas 2026](https://www.fetch.ai/events/hackathons/merry-shipmas-2026-a-christmas-hackathon-by-nerdconf-x-fetch-ai/hackpack), la entrega debe mostrar una tarea real con herramientas y servicios externos, completada en ASI:One. Antes de cualquier publicación hace falta autorización del operador.

1. Prepará un servicio con endpoint HTTPS para el agente y una semilla privada estable. Solo para ejecución autorizada en red, definí AGENT_SEED, AGENT_ENDPOINT, AGENT_PORT y AGENT_NETWORK=1. Ejecutá el mismo main.py. Ese modo inicia el SDK y habilita la publicación del manifiesto.
2. Registrá y categorizá el agente en Agentverse. Agregá su dirección comprobada al README junto al nombre y las etiquetas innovationlab y hackathon. Verificá descubrimiento, tarjetas y recorrido textual en ASI:One.
3. Probá la integración externa con un proveedor autorizado y datos simulados. Grabá la demostración de 3 a 5 minutos dentro de ASI:One. Explicá el problema, el valor y el resultado producido.
4. Presentá el enlace a un repositorio público con código, recursos y pasos reproducibles junto con el video y la referencia al agente. El ensayo local no acredita estos pasos.
