# Checklist de entrega final — Dr Anselmo (Issue #43)

- **Cierre oficial del submit:** Domingo **20/12/2026 04:59 ART** (`07:59 UTC`).
- **Objetivo del equipo:** Entregar el **sábado 19/12 a la noche** con margen.
- **Responsables:** Luigi hace el submit; Leandro revisa el checklist completo antes de confirmar.

---

## Verificación automática (correr antes de entregar)

```bash
python3 scripts/preflight_submission.py
```

Para exigir también cero placeholders en `README.md` y presencia de `NEXT-30-DAYS.md`:

```bash
python3 scripts/preflight_submission.py --strict
```

---

## Checklist oficial (#43)

- [ ] `ms_next_step` sin pendientes.
- [ ] Main Challenge **`fetch-hired`** y power-ups (Nebius + Luxor si aplica) confirmados en `/ms/challenges` (#3).
- [ ] Agente online 24/7 y respondiendo en **ASI:One** con ack inmediato y latencia < 20 s (#4, #5).
- [ ] Landing en vivo con disclaimer legal, aviso de privacidad y derivación ANSES 130 visibles (#11, #27, #39).
- [ ] **Gate 2/2/1** completo en la plataforma (#37).
- [ ] Repo público con `README.md` actualizado (sin `_PEGAR_DIRECCION_` ni `_TU_HANDLE_`), `NEXT-30-DAYS.md`, pruebas de Nebius y Luxor, y link al video demo (#41).
- [x] **Auditoría de secretos en repo e historial (`git log -p`)**: verificada en verde el `2026-12-12` mediante `scripts/preflight_submission.py` (volver a correr justo antes del submit final).
- [ ] Submit hecho y captura de la confirmación pegada en #43.

---

## Post-submit: People's Choice en ASI:One
- **Ventana de votación:** Domingo **20/12 05:00 ART** al Miércoles **23/12 20:59 ART**.
- **Regla:** Avisar a usuarios reales, familiares y conocidos que pueden votar por Dr Anselmo en ASI:One (**el equipo no puede votarse a sí mismo**).
