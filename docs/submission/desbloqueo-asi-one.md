# Runbook — Destrabar vínculo ASI:One ↔ Merry Shipmas y unirse a `fetch-hired` (Issue #3)

> **Estado:** Bloqueante D1. Requiere sesión autenticada del navegador (Google / Merry Shipmas / ASI:One).

## Problema registrado
- `ms_join_challenge fetch-hired` devuelve `FETCH_SIGNUP_REQUIRED`.
- En `/ms/challenges` aparece `CONNECT ASI:ONE TO PICK YOUR CHALLENGES`.
- El enlace `Connect in a new tab →` (`/ms/build?activate=1`) recarga la página sin completar el vínculo.
- Cuenta existente de ASI:One: Google de Luigi (`@luigi-canoro`). Dueño del proyecto `doctor-anselmo`: Leandro.

---

## Paso a paso de resolución (en orden)

### Paso 1 — Intento limpio en navegador de Luigi (2 min)
1. Abrir un navegador normal (sin contenedor/sandbox, con cookies de terceros permitidas para `app.merryshipmas.com` y `asi1.ai`).
2. Verificar sesión activa en [https://asi1.ai](https://asi1.ai) con el mismo correo de Google de `@luigi-canoro`.
3. En otra pestaña, iniciar sesión en [https://app.merryshipmas.com/ms/challenges](https://app.merryshipmas.com/ms/challenges) y confirmar que el proyecto activo es **`doctor-anselmo`**.
4. Hacer clic en **Connect in a new tab →** (`/ms/build?activate=1`) y revisar si aparece algún bloqueador de pop-ups o redirección OAuth.

### Paso 2 — Plan B: vínculo desde la cuenta dueña del proyecto (Leandro)
Si `/ms/build?activate=1` sigue recargando en bucle (posible restricción de owner del proyecto):
1. Leandro inicia sesión en `asi1.ai` y en `app.merryshipmas.com` como owner de `doctor-anselmo`.
2. Repite el paso 1 desde `/ms/challenges`.

### Paso 3 — Escalar en `#help-fetch` (mensaje listo para copiar y pegar)
Si sigue devolviendo `FETCH_SIGNUP_REQUIRED`, publicar en `#help-fetch` ([https://merryshipmas.com/chat](https://merryshipmas.com/chat)) adjuntando captura del banner:

```text
Hola equipo! En el proyecto `doctor-anselmo` estamos intentando unirnos al Main Challenge `fetch-hired`, pero `ms_join_challenge fetch-hired` devuelve `FETCH_SIGNUP_REQUIRED`.

Ya tenemos cuenta activa en ASI:One (`@luigi-canoro`) y probamos el botón "Connect in a new tab →" (`/ms/build?activate=1`) logueados en `app.merryshipmas.com` y `asi1.ai` en el mismo navegador, pero solo recarga la página sin vincular.

¿Nos pueden ayudar a destrabar el vínculo ASI:One ↔ Merry Shipmas para el proyecto `doctor-anselmo`? (Adjunto captura del banner). Gracias!
```

### Paso 4 — Apenas se destrabe: reclamar Main Challenge y Power-ups
1. Correr `ms_join_challenge fetch-hired` (**preview** primero y luego **confirm**).
2. Confirmar los **Power-ups** elegidos (máximo 2 según [merryshipmas.com/rules](https://merryshipmas.com/rules)):
   - **Nebius** (modelos open weight en Token Factory)
   - **Luxor Agent Cloud** (`luxor-sandbox`) *(sujeto a decisión de Luigi sobre tarjeta para los USD 100 de crédito)*
   - *(Shelled queda opcional)*
3. Volver a correr `ms_next_step` y guardar captura de `/ms/challenges` mostrando **`fetch-hired`** como Main Challenge.

---

## Criterios de aceptación (evidencia para cerrar #3)
- [ ] Captura de `/ms/challenges` mostrando `fetch-hired` como Main Challenge.
- [ ] Power-ups confirmados y anotados en el epic #45.
- [ ] Salida de `ms_next_step` pegada en el comentario del issue #3.
