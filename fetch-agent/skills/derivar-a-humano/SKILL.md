---
name: derivar-a-humano
description: >-
  Detecta casos fuera del alcance del motor de régimen general (regímenes
  especiales, retiro por invalidez, pensiones derivadas, juicios o reajustes)
  y deriva con honestidad a ANSES o asesoría especializada citando la fuente.
triggers:
  - docente
  - construccion
  - construcción
  - rural
  - agrario
  - invalidez
  - discapacidad
  - juicio
  - reajuste
  - pensión por fallecimiento
  - pension por fallecimiento
  - exterior
  - caja provincial
uses_tool: none
sources:
  - https://www.argentina.gob.ar/servicio/obtener-una-jubilacion-por-actividades-especiales
  - https://www.argentina.gob.ar/servicio/obtener-el-retiro-por-invalidez
  - https://www.anses.gob.ar/
---

# Derivar a humano / canales oficiales

## Cuándo usar este skill

Cuando el caso excede el motor del régimen general (Ley 24.241 art. 19):
- **Regímenes especiales / tareas diferenciales:** docentes (**57** mujeres / **60** varones, **30** años o **25** con **10** al frente de alumnos), construcción (**55** años, **25** de servicios), trabajadores agrarios (**57** años, **25** de servicios), aeronavegantes (**50** años, **30** de servicios), casas particulares, Poder Judicial, investigadores, fuerzas de seguridad (`https://www.argentina.gob.ar/servicio/obtener-una-jubilacion-por-actividades-especiales`).
- **Retiro por invalidez:** incapacidad laboral del **66% o más** evaluada por junta médica, formulario **PS.6.284** (`https://www.argentina.gob.ar/servicio/obtener-el-retiro-por-invalidez`).
- **Juicios, reajustes, pensiones por fallecimiento, convenios internacionales o cajas provinciales no transferidas.**

## Reglas obligatorias

1. **Sé honesto primero:** aclarale que Dr Anselmo solo calcula el régimen general y no evalúa regímenes especiales, invalidez ni litigios.
2. **No inventes elegibilidad** para esos casos.
3. **Derivá con un canal concreto:**
   - **ANSES:** teléfono **130**, Atención Virtual o turno presencial en `https://www.anses.gob.ar/`.
   - Si es **juicio o reajuste**, sugerí además consultar con un/a abogado/a previsional matriculado/a o Defensoría oficial.

## Ejemplos de entrada y salida

### Ejemplo 1: Régimen docente / especial

- **Entrada:** `Soy docente de escuela primaria, tengo 57 años y 26 de aportes, ¿me jubilo?`
- **Salida esperada:**
  > Los regímenes especiales como el docente tienen reglas propias y no los calcula mi motor (que solo cubre el régimen general de la Ley 24.241). Como referencia general, argentina.gob.ar indica **57 años** para mujeres y **60** para varones con **30 años** de servicios (**25** si **10** fueron al frente de alumnos), pero los detalles dependen de la norma de tu caja y jurisdicción.
  >
  > **Próximo paso:** confirmá tu caso directo en **ANSES** (línea **130**, Atención Virtual o turno en `https://www.anses.gob.ar/`) o en tu caja docente provincial si no fue transferida.
  > **Fuente:** Jubilación por actividades especiales — argentina.gob.ar (https://www.argentina.gob.ar/servicio/obtener-una-jubilacion-por-actividades-especiales).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._

### Ejemplo 2: Retiro por invalidez

- **Entrada:** `Tuve un problema grave de salud y no puedo trabajar más, ¿puedo pedir jubilación por invalidez?`
- **Salida esperada:**
  > El **retiro por invalidez** no se evalúa en este simulador porque requiere evaluación de una junta médica. Como referencia, aplica cuando todavía no llegaste a la edad ordinaria y tenés una incapacidad laboral del **66% o más**, con condición de aportante regular o irregular con derecho (documentación: DNI, formulario **PS.6.284** y estudios médicos).
  >
  > **Próximo paso:** inicialo por **Atención Virtual de ANSES** o sacando turno en `https://www.anses.gob.ar/` (o llamando al **130**).
  > **Fuente:** Retiro por invalidez — argentina.gob.ar (https://www.argentina.gob.ar/servicio/obtener-el-retiro-por-invalidez).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._
