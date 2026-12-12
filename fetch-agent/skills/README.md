# Skills de Dr Anselmo

Estructura de skills y playbooks adaptada para el agente Fetch.ai (`fetch-agent/`):

| Skill | Intención | Herramienta / Fuente principal |
|---|---|---|
| `evaluar-jubilacion-ordinaria` | Evaluar si alcanza edad y aportes (régimen general) | `jubilacion_specialist.py` + Ley 24.241 art. 19 |
| `moratoria-y-plan-de-pagos` | Moratorias vigentes y cierre de la Ley 27.705 | ANSES + Ley 24.476 + Res. ANSES 76/2023 |
| `puam` | Pensión Universal para el Adulto Mayor | Ley 27.260 arts. 13–16 + Res. ANSES 327/2026 |
| `historia-laboral` | Consultar aportes registrados en Mi ANSES | argentina.gob.ar (Historia Laboral) |
| `derivar-a-humano` | Regímenes especiales, invalidez, juicios o reclamos | ANSES (130 / Atención Virtual) |
| `tono-dr-anselmo` | Voz cálida, voseo rioplatense, respuesta primero y citas | Guía de marca Dr Anselmo |

## Reglas transversales

1. **El motor decide:** toda evaluación numérica de elegibilidad pasa por `jubilacion_specialist.py`.
2. **Cada número con su fuente:** ninguna cifra se entrega sin cita oficial o aclaración de simulación.
3. **Si falta un dato, preguntar:** nunca adivinar edad, género o años de aportes.
4. **SLA < 15 s:** respuestas locales o con fallback determinístico dentro del límite del Chat Protocol.
