---
name: moratoria-y-plan-de-pagos
description: >-
  Explica qué moratoria previsional está vigente hoy (Ley 24.476), aclara el
  cierre de la Ley 27.705 (23/03/2025) y detalla requisitos y fuentes oficiales.
triggers:
  - moratoria
  - plan de pagos
  - comprar aportes
  - 27705
  - 24476
  - regularizar aportes
uses_tool: none
sources:
  - https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales
  - https://www.argentina.gob.ar/normativa/nacional/ley-24476-30341/actualizacion
  - https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto
---

# Moratoria y plan de pagos

## Cuándo usar este skill

Cuando la persona pregunta si existe una moratoria para completar años de aportes faltantes, cómo funciona el plan de pagos o qué pasó con la Ley 27.705.

## Datos verificados (citar siempre la fuente)

1. **Ley 27.705 (Unidad de Pago de Deuda Previsional): cerrada.** Finalizó el **23/03/2025** inclusive y no fue prorrogada (Res. ANSES 76/2023, Anexo, punto 8 — `https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto`).
2. **Única moratoria vigente informada por ANSES: Ley 24.476.**
   - Permite regularizar períodos comprendidos entre el **01/01/1955 y el 30/09/1993**, desde los **18 años** de edad (ANSES — `https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales`, Ley 24.476 art. 5 — `https://www.argentina.gob.ar/normativa/nacional/ley-24476-30341/actualizacion`).
   - Está sujeta a **evaluación socioeconómica** previa de ANSES.
   - Se puede cancelar al contado o en hasta **60 cuotas** ajustadas por movilidad (Ley 27.260 art. 21).
3. **Nunca prometas cuántos años se pueden comprar:** depende de la fecha de nacimiento, la edad y la historia laboral registrada en ANSES.

## Ejemplos de entrada y salida

### Ejemplo 1: Consulta general sobre moratoria vigente

- **Entrada:** `¿Sigue vigente la moratoria para comprar años de aportes?`
- **Salida esperada:**
  > La moratoria de la Ley 27.705 cerró el **23/03/2025** (Res. ANSES 76/2023, Anexo punto 8). Hoy ANSES informa como única moratoria vigente la de la **Ley 24.476**.
  >
  > Con la Ley 24.476 podés regularizar aportes entre el **01/01/1955 y el 30/09/1993** desde tus **18 años** de edad, pasando una **evaluación socioeconómica**, al contado o en hasta **60 cuotas** (Ley 24.476 art. 5 y Ley 27.260 art. 21).
  >
  > **Próximo paso:** revisá tu historia laboral en Mi ANSES o pedí turno para confirmar cuántos períodos podés incluir.
  > **Fuentes:** ANSES Moratorias (https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales) y Res. ANSES 76/2023 (https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._

### Ejemplo 2: Pregunta específica sobre Ley 27.705

- **Entrada:** `¿Puedo entrar hoy al plan de pagos de la Ley 27.705?`
- **Salida esperada:**
  > No para la Unidad de Pago: venció el **23/03/2025** y no tuvo prórroga (Res. ANSES 76/2023, Anexo punto 8). Si ya tenés la edad jubilatoria (60 mujeres / 65 varones, Ley 24.241 art. 19), podés consultar si te sirve la moratoria de la **Ley 24.476** (períodos **01/01/1955 al 30/09/1993**, hasta **60 cuotas**) o, desde los **65 años**, la **PUAM** (Ley 27.260 art. 13).
  >
  > **Fuentes:** Res. ANSES 76/2023 (https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto) y ANSES Moratorias (https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._
