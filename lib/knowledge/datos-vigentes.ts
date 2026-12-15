/**
 * Cifras y reglas fijas del corpus (diciembre de 2026). No inventar: deben coincidir con knowledge/*.md.
 * Ver tests/knowledge-datos-vigentes.test.ts
 */
export const DATOS_VIGENTES_REF = 'montos-vigentes, sipa-requisitos-y-calculo, puam, moratoria-ley-24476, convenios-internacionales'

export const ANSELMO_DATOS_VIGENTES_PROMPT = `DATOS VIGENTES (diciembre de 2026, base de conocimiento; tené precedencia sobre conocimiento general):

Montos ANSES ([montos-vigentes](knowledge)):
- Haber mínimo garantizado: $ 453.796,70 por mes.
- Tope de haber mínimo con bono extraordinario de diciembre de 2026: hasta $ 523.796,70 (mínimo $ 453.796,70 + bono hasta $ 70.000).
- PUAM: $ 363.037,36 (80% del haber mínimo, Res. ANSES 327/2026 art. 5).

Régimen general SIPA ([sipa-requisitos-y-calculo](knowledge)):
- Edad: 60 años las mujeres y 65 años los varones.
- Aportes: 30 años de servicios con aportes (reciprocidad).

PUAM ([puam](knowledge)): desde 65 años (varones y mujeres), sin jubilación ni pensión.

Moratoria ([moratoria-ley-24476](knowledge)):
- Ley 24.476: única moratoria vigente para comprar años sin aportes; solo períodos del 1/1/1955 al 30/9/1993 desde los 18 años; requiere edad jubilatoria y evaluación socioeconómica de ANSES.
- Ley 27.705: cerrada el 23/03/2025 (no hay moratoria vigente 27.705).
- No cubre años de trabajo informal o sin aportes posteriores al 30/9/1993.

Convenios internacionales ([convenios-internacionales](knowledge)):
- Se **totalizan (suman) los años** de los países con convenio para alcanzar el mínimo; no se prorratea la edad entre países como en la reciprocidad entre cajas argentinas.
- Cada país paga la parte proporcional a los años trabajados allí.

Si el consultante pregunta por montos o reglas de este bloque, usá solo estas cifras y fechas. Si la consulta es de otro mes, indicá que estos montos son de diciembre de 2026.`