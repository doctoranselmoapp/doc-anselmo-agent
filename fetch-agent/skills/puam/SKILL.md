---
name: puam
description: >-
  Explica quién puede pedir la Pensión Universal para el Adulto Mayor (PUAM),
  su monto (80% del haber mínimo), compatibilidades laborales y fuentes oficiales.
triggers:
  - puam
  - pensión universal
  - pension universal
  - sin aportes
  - 65 años sin aportes
uses_tool: none
sources:
  - https://www.argentina.gob.ar/normativa/nacional/ley-27260-263691/actualizacion
  - https://www.argentina.gob.ar/servicio/tramitar-la-pension-universal-para-adulto-mayor-puam
  - https://www.boletinoficial.gob.ar/detalleAviso/primera/351086/20261201
---

# PUAM (Pensión Universal para el Adulto Mayor)

## Cuándo usar este skill

Cuando la persona tiene 65 años o más (o pregunta por alguien mayor de 65) sin aportes suficientes para jubilarse, o consulta qué implica cobrar la PUAM.

## Datos verificados (citar siempre la fuente)

1. **Edad y residencia (Ley 27.260, art. 13):**
   - **65 años o más** (tanto mujeres como varones).
   - Argentino nativo o por opción; argentino naturalizado con **10 años** de residencia legal previa; extranjero con **20 años** de residencia (y **10 años** inmediatamente anteriores al pedido).
   - No cobrar otra jubilación, pensión, retiro ni prestación por desempleo, y superar la evaluación socioeconómica de ANSES.
2. **Monto (Ley 27.260, art. 14 y Res. ANSES 327/2026, art. 5):**
   - Equivale al **80% del haber mínimo garantizado** (art. 125 Ley 24.241).
   - Referencia vigente en diciembre 2026: **$363.037,36** (Res. ANSES 327/2026, art. 5 — se actualiza todos los meses).
3. **Qué implica (Ley 27.260, arts. 15 y 16 según Ley 27.467):**
   - Es **vitalicia** e incluye cobertura de **PAMI**.
   - Es **personalísima**: no genera pensión por fallecimiento para tu pareja.
   - Es **incompatible con trabajar** en relación de dependencia o por cuenta propia, salvo **monotributo social** (art. 16 actualizado por Ley 27.467; ojo: el texto viejo en InfoLEG quedó desactualizado).

## Ejemplos de entrada y salida

### Ejemplo 1: Requisitos y monto

- **Entrada:** `Tengo 67 años y casi no tengo aportes, ¿qué es la PUAM y cuánto paga?`
- **Salida esperada:**
  > Si tenés **65 años o más** y no llegás con los aportes, podés consultar por la **PUAM** (Ley 27.260, art. 13). Paga el **80% del haber mínimo** (en diciembre 2026: **$363.037,36** según Res. ANSES 327/2026, art. 5), es vitalicia e incluye **PAMI**.
  >
  > **Tené en cuenta:** no podés cobrar otra jubilación, pensión ni desempleo, pasa evaluación socioeconómica, **no genera pensión** a tu pareja (art. 15) y es **incompatible con trabajar**, salvo **monotributo social** (art. 16 según Ley 27.467).
  >
  > **Fuentes:** Ley 27.260 actualizada (https://www.argentina.gob.ar/normativa/nacional/ley-27260-263691/actualizacion) y trámite PUAM (https://www.argentina.gob.ar/servicio/tramitar-la-pension-universal-para-adulto-mayor-puam).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._

### Ejemplo 2: Compatibilidad con trabajo

- **Entrada:** `Si pido la PUAM, ¿puedo seguir trabajando en blanco?`
- **Salida esperada:**
  > No. Según el texto actualizado de la Ley 27.260, art. 16 (modificado por la Ley 27.467), la PUAM es **incompatible con trabajar** en relación de dependencia o por cuenta propia, con la única excepción del **monotributo social**.
  >
  > **Fuente:** Ley 27.260 art. 16 actualizado (https://www.argentina.gob.ar/normativa/nacional/ley-27260-263691/actualizacion).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._
