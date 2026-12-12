# Guion de video demo (60–90 segundos) — Dr Anselmo (Issue #41)

**Duración objetivo:** `75 segundos` (ritmo calmo, voz clara, sin música invasiva).
**Resolución:** `1920×1080`, zoom de navegador al `110%` para que los textos y citas se lean perfecto en pantalla chica.

---

## Escaleta toma por toma

| Tiempo | Pantalla / Toma | Guion (voz en off — voseo claro) |
|---|---|---|
| **0:00 – 0:12** | Landing de Dr Anselmo (`brand/og.png` / Hero + frase «¿Ya te podés jubilar? Preguntale a Dr Anselmo.») | «En Argentina, saber si ya te podés jubilar es un laberinto entre leyes, moratorias vencidas y páginas difíciles de leer. Por eso creamos a **Dr Anselmo**: un agente especialista que te orienta en un minuto, en lenguaje claro y sin pedirte tu clave ni tu CUIL.» |
| **0:12 – 0:34** | Pestaña en vivo de **ASI:One** (`https://asi1.ai/ai/<handle>`). Pegar el prompt en una línea: *«Tengo 63 años, soy mujer y tengo 27 años de aportes, ¿me puedo jubilar?»* Mostrar el `ChatAcknowledgement` inmediato y la respuesta estructurada en < 5 s. | «Acá lo probamos en vivo desde ASI:One. Una mujer de 63 años con 27 años de aportes pregunta si ya se puede jubilar. Dr Anselmo arranca con el aviso de orientación inicial y privacidad, aplica el motor determinístico sobre la Ley 24.241 y calcula la compensación 2 por 1 por exceso de edad del artículo 19.» |
| **0:34 – 0:50** | Hacer scroll lento sobre el resultado: **Sello / veredicto**, qué falta, alternativas vigentes (Tareas de Cuidado, seguir aportando), aclaración de que la moratoria Ley 27.705 Cap. II venció en marzo 2025, montos de diciembre 2026 (Res. ANSES 327/2026) y links oficiales. | «No hacemos fine-tuning: el motor determinístico decide con reglas verificadas, y cada número cita su fuente oficial de `argentina.gob.ar` y el Boletín Oficial. Incluso te avisa qué moratoria venció para que nadie te engañe.» |
| **0:50 – 1:05** | Corte rápido (split o cambio de pestaña) mostrando: **(1)** respuesta del modelo open weight en **Nebius Token Factory** (log/captura en la landing o agente), y **(2)** ejecución en **Luxor Sandbox** corriendo el chequeo de fuentes/índice del corpus Markdown (`knowledge/`). | «Para explicar con empatía usamos modelos open weight en **Nebius Token Factory**, y en **Luxor Sandbox** corre la computadora personal de Dr Anselmo verificando el corpus en Markdown y las fuentes oficiales.» |
| **1:05 – 1:15** | Vuelta a la landing con el disclaimer visible y el link directo al agente en ASI:One. | «Dr Anselmo da orientación inicial y nunca reemplaza a ANSES. Probá tu consulta en ASI:One o en nuestra landing — los links están en la descripción.» |

---

## Checklist técnico antes de grabar
- [ ] Notificaciones de macOS en modo **No molestar**.
- [ ] Ninguna variable `.env`, token ni API key visible en terminales o pestañas.
- [ ] Prompt de prueba ya copiado en el portapapeles para no perder tiempo tipeando.
- [ ] Probar el flujo completo 1 vez antes de grabar para confirmar latencia < 10 s en ASI:One.
- [ ] Subir el video (YouTube no listado / Loom / plataforma pedida) y pegar el enlace en `README.md`.
