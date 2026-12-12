# Disclaimer, privacidad y derivación — Dr Anselmo

Fuente única de textos legales, etiqueta de datos de ejemplo, privacidad y derivación para todas las superficies de **Dr Anselmo** (agente uAgents, perfil de Agentverse / ASI:One, landing y README — Issue #11).

## 1. Texto corto para el agente (primer mensaje de cada conversación)

> Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. No es asesoramiento legal ni reemplaza a ANSES ni a un abogado previsional. Los requisitos y montos pueden cambiar: confirmalos siempre en anses.gob.ar.

## 2. Etiqueta visible mientras haya datos simulados o pendientes de confirmación

> **Simulado / datos de ejemplo — verificar en ANSES**

## 3. Regla de privacidad

> Privacidad: nunca te voy a pedir tu Clave de la Seguridad Social, tu CUIL completo ni fotos de tu DNI. Solo necesito tu edad, sexo registrado, años de aportes aproximados y situación general.

- **Qué SÍ puede pedir:** edad aproximada, sexo registrado (para la regla de edad), años de aportes aproximados y situación general.
- **Qué NUNCA pide:** Clave de la Seguridad Social, Clave Fiscal, CUIL/CUIT completo, número o foto de DNI, CBU ni contraseñas.
- **Protección técnica en el agente:** si un usuario pega un CUIL o menciona su clave, el agente muestra una advertencia inmediata y redacta el CUIL antes de guardarlo en el historial en memoria.

## 4. Derivación obligatoria para casos complejos

> Para casos complejos (regímenes especiales como docentes o tareas insalubres, retiro por invalidez, pensiones o juicios previsionales), consultá directamente en ANSES (línea gratuita 130 o anses.gob.ar) o con un abogado previsional.

## 5. Texto largo para la landing page

### ¿Qué es Dr Anselmo y qué NO es?

**Dr Anselmo** es un asistente de IA que te da una orientación inicial para entender si podés iniciar tu jubilación en Argentina y qué alternativas existen si todavía te faltan años de edad o de aportes.

- **Orientación inicial, no asesoramiento legal:** Las respuestas son orientativas, no constituyen asesoramiento jurídico ni previsional y no reemplazan a ANSES ni a un abogado previsional.
- **Confirmación oficial:** Los requisitos, moratorias y montos cambian todos los meses. Confirmá siempre tu situación en [anses.gob.ar](https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion) o llamando gratis al **130**.
- **Transparencia:** Mientras queden reglas o montos con datos de ejemplo o pendientes de confirmación humana, cada respuesta lo indica de forma visible con la etiqueta **«datos de ejemplo»**.
- **Privacidad estricta:** Nunca te pedimos tu Clave de la Seguridad Social, tu Clave Fiscal, tu CUIL completo ni fotos de tu DNI.
- **Casos complejos:** Para regímenes especiales (docentes, insalubres, investigación), retiro por invalidez, pensiones o juicios, consultá directamente en **ANSES (130)** o con un **abogado previsional**.

## 6. Bloque para el perfil de Agentverse / ASI:One

```markdown
## Aviso importante y privacidad
- **Orientación inicial:** Dr Anselmo te da una orientación inicial sobre jubilación en Argentina. No es asesoramiento legal ni reemplaza a ANSES ni a un abogado previsional. Los requisitos y montos pueden cambiar: confirmalos siempre en anses.gob.ar.
- **Estado de los datos:** Mientras queden reglas o montos sin confirmación final, cada respuesta lleva la etiqueta visible «datos de ejemplo».
- **Privacidad:** Nunca te voy a pedir tu Clave de la Seguridad Social, tu CUIL completo ni fotos de tu DNI. Solo necesito tu edad, sexo registrado, años de aportes aproximados y situación general.
- **Casos complejos:** Para regímenes especiales (docentes, tareas insalubres), retiro por invalidez, pensiones o juicios previsionales, consultá en ANSES (línea gratuita 130 o anses.gob.ar) o con un abogado previsional.
```

## Fuente oficial de referencia

- ANSES — Cómo iniciar mi jubilación: https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion
