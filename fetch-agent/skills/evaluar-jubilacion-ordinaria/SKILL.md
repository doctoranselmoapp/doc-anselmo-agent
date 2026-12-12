---
name: evaluar-jubilacion-ordinaria
description: >-
  Evalúa si una persona cumple los requisitos de edad y años de aportes del
  régimen general argentino (Ley 24.241) usando el motor determinístico
  jubilacion_specialist.py, pide los datos faltantes sin inventar y cita la fuente.
triggers:
  - me puedo jubilar
  - edad para jubilarme
  - años de aportes
  - régimen general
  - compensación por edad
  - ley 24241
uses_tool: jubilacion_specialist.evaluate_sync
sources:
  - https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion
  - https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia
  - https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion
---

# Evaluar jubilación ordinaria (régimen general)

## Cuándo usar este skill

Cuando la persona pregunta si ya se puede jubilar, cuánto le falta, o da su edad, género (`mujer` u `hombre`) y años de aportes bajo el régimen general.

## Reglas obligatorias

1. **Nunca calcules elegibilidad a mano ni con el LLM:** llamá siempre a `jubilacion_specialist.evaluate_sync(user_text)`.
2. **Si faltan datos (edad, género o aportes):** preguntá solo lo que falta en voseo claro, sin inventar números ni asumir el género.
3. **Cada número lleva su fuente:**
   - Régimen general: **60 años** para mujeres, **65 años** para varones y **30 años de aportes** (Ley 24.241, art. 19 — `https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion`).
   - Compensación por edad excedente: cada **2 años** de edad por encima de la mínima compensa **1 año** de aportes faltante (Ley 24.241, art. 19 — `https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia`).
4. **Incluí siempre el aviso:** orientación inicial / datos de muestra cuando aplique, verificar en ANSES.

## Ejemplos de entrada y salida

### Ejemplo 1: Datos completos (todavía no llega)

- **Entrada:** `Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?`
- **Salida esperada:**
  > Todavía no cumplís los 30 años de aportes en el régimen general (Ley 24.241, art. 19). Con 63 años ya superás la edad mínima para mujeres (60 años) y te faltan ~3 años de aportes (recordá que ANSES evalúa también si corresponde compensación por edad excedente con tu fecha exacta de nacimiento).
  >
  > **Alternativas para revisar:** seguir aportando hasta completar los 30 años o consultar la moratoria vigente (Ley 24.476, solo períodos 1955–09/1993).
  >
  > **Fuentes:** Ley 24.241 art. 19 (https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion) y trámite ANSES (https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion).
  > _Orientación inicial con datos de muestra; no es asesoramiento legal ni reemplaza a ANSES._

### Ejemplo 2: Faltan datos

- **Entrada:** `Tengo 64 años, ¿ya me puedo jubilar?`
- **Salida esperada:**
  > Para orientarte me faltan dos datos: si tu sexo registrado es **mujer** (edad mínima **60 años**) u **hombre** (**65 años**), y cuántos **años de aportes** tenés (el régimen general pide **30 años** según Ley 24.241, art. 19).
  >
  > **Fuente:** Ley 24.241 art. 19 (https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion).
  > _Orientación inicial; no es asesoramiento legal ni reemplaza a ANSES._
