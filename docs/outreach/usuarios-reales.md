# Plan de usuarios reales (fuera del hackatón) — Dr Anselmo (Issue #35)

> **Por qué importa:** «Do real people use it?» vale **20 puntos** en el juzgamiento y solo cuentan personas reales de afuera verificadas (no builders, ni testers del evento, ni votantes).
> **Meta:** contactar al menos **20 personas reales**, lograr **≥ 10 usos reales verificados** y convertir al menos **1 comentario real** en un cambio publicado.

---

## 1. Mensajes listos para enviar (cortos, honestos y con disclaimer)

### Opción A — Familiares y vecinos (55–70 años)
```text
Hola [Nombre]! Con un amigo armamos a Dr Anselmo, un chat gratuito que te orienta en 1 minuto para saber si ya te podés jubilar en Argentina o qué opciones tenés si te faltan aportes.

Es orientación inicial (no reemplaza a ANSES ni a un abogado) y NUNCA te pide tu clave de Mi ANSES, tu CUIL ni foto del DNI — solo edad, sexo registrado y años aproximados de aportes.

¿Te animás a probarlo y decirme qué te pareció o qué no se entendió?
Link: [PEGAR_URL_LANDING_O_ASI_ONE]
```

### Opción B — Hijos / familiares que ayudan a sus padres con la jubilación
```text
Hola [Nombre]! Estamos probando Dr Anselmo, un asistente gratuito que ayuda a entender los requisitos de jubilación en ANSES (edad, aportes, exceso de edad 2x1, PUAM, tareas de cuidado) sin jerga legal.

Aclaro: da orientación inicial y no reemplaza a ANSES ni pide datos sensibles (ni clave, ni CUIL, ni DNI).

Si tenés a tus viejos o algún familiar cerca de jubilarse, ¿lo probás 2 minutos y me contás qué mejorarías?
Link: [PEGAR_URL_LANDING_O_ASI_ONE]
```

### Opción C — Contadores, gestores de confianza o centros de jubilados
```text
Hola [Nombre], ¿cómo andás? Armamos un proyecto abierto llamado Dr Anselmo para dar orientación inicial gratuita sobre jubilación en Argentina usando fuentes oficiales (Ley 24.241, PUAM, Ley 27.705, Res. ANSES 327/2026).

No reemplaza el asesoramiento profesional ni a ANSES, y deriva casos complejos (docentes, invalidez, juicios) al 130 o a un abogado previsional. Tampoco pide CUIL ni claves.

Me serviría muchísimo tu mirada crítica: ¿te puedo pasar el link para que lo pruebes 2 minutos y me digas si ves algún error o algo confuso?
Link: [PEGAR_URL_LANDING_O_ASI_ONE]
```

---

## 2. Lista de 20 personas reales a contactar (usar iniciales o alias — nunca PII ni teléfonos en el repo)

| # | Alias / Grupo | Segmento | Responsable | Invitado | Usó el agente | Comentario clave | Issue creado |
|---|---|---|---|---|---|---|---|
| 1 | Familiar 1 | Familia (60+) | Luigi | [ ] | [ ] | | |
| 2 | Familiar 2 | Familia (55–65) | Luigi | [ ] | [ ] | | |
| 3 | Familiar 3 | Hijo/a de persona 60+ | Luigi | [ ] | [ ] | | |
| 4 | Vecino/a 1 | Vecinos | Luigi | [ ] | [ ] | | |
| 5 | Vecino/a 2 | Vecinos | Luigi | [ ] | [ ] | | |
| 6 | Grupo WhatsApp 1 | Grupo barrio/familia | Luigi | [ ] | [ ] | | |
| 7 | Grupo WhatsApp 2 | Grupo barrio/familia | Luigi | [ ] | [ ] | | |
| 8 | Centro jubilados 1 | Centro de jubilados | Luigi | [ ] | [ ] | | |
| 9 | Contador/a 1 | Profesional de confianza | Luigi | [ ] | [ ] | | |
| 10 | Abogado/a previsional | Profesional (doble valor: valida #21) | Luigi | [ ] | [ ] | | |
| 11 | Familiar 4 | Familia (60+) | Leandro | [ ] | [ ] | | |
| 12 | Familiar 5 | Familia (55–65) | Leandro | [ ] | [ ] | | |
| 13 | Familiar 6 | Hijo/a de persona 60+ | Leandro | [ ] | [ ] | | |
| 14 | Vecino/a 3 | Vecinos | Leandro | [ ] | [ ] | | |
| 15 | Vecino/a 4 | Vecinos | Leandro | [ ] | [ ] | | |
| 16 | Grupo WhatsApp 3 | Grupo amigos/familia | Leandro | [ ] | [ ] | | |
| 17 | Grupo WhatsApp 4 | Grupo trabajo | Leandro | [ ] | [ ] | | |
| 18 | Centro jubilados 2 | Centro de jubilados | Leandro | [ ] | [ ] | | |
| 19 | Contador/a 2 | Profesional de confianza | Leandro | [ ] | [ ] | | |
| 20 | Referente ANSES / RRHH | Profesional | Leandro | [ ] | [ ] | | |

---

## 3. Verificación de telemetría (antes de invitar gente)

Asegurar en el entorno del agente online (`fetch-agent/.env`) que están cargadas las variables de Merry Shipmas para que `fetch_users_ping.py` registre cada persona única con `hashed_person_id = u_<24 hex>` (sin PII):

```bash
MS_PROJECT_ID=...
MS_INGEST_KEY=...
```

Verificación automatizada offline:
```bash
cd fetch-agent && python3 test_smoke.py -k test_agent_handler_and_telemetry_hash
```

---

## 4. Criterios de aceptación (#35)
- [ ] Al menos **10 personas reales** de afuera del hackatón usaron Dr Anselmo (telemetría registrada + tabla actualizada).
- [ ] Comentarios anotados en la tabla y al menos **1 comentario** convertido en issue nuevo y cambio publicado.
