---
type: regla
titulo: Regla determinista — Jubilación ordinaria (régimen general Ley 24.241)
fuente_url: https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion
articulos: "Ley 24.241, Art. 19"
verificado_el: "2026-12-12"
verificado_por: "Luigi (@luigimdpdev)"
vigente: "sí"
---

# Regla de elegibilidad — Jubilación ordinaria (régimen general)

Esta es la regla determinista que usa el motor de **Dr Anselmo** para orientar sobre jubilación ordinaria en el régimen general (SIPA — relación de dependencia, autónomos y monotributistas).

## Condiciones base (Ley 24.241, Art. 19)
- **Edad mínima:**
  - **Mujer:** 60 años.
  - **Varón:** 65 años.
- **Aportes mínimos:** **30 años** de servicios con aportes computables.

## Compensación por exceso de edad («2 por 1», Art. 19)
Si ya superaste la edad mínima, el exceso de edad compensa años de aportes faltantes a razón de **2 años de edad excedente = 1 año de aportes**:

```text
exceso_edad = max(0, edad - edad_minima)
compensacion_aportes = exceso_edad / 2
aportes_efectivos = aportes_reales + compensacion_aportes
elegible = (edad >= edad_minima) y (aportes_efectivos >= 30)
```

### Ejemplos concretos
- Mujer de **60 años** con **30 años de aportes** → **Elegible**.
- Mujer de **64 años** con **28 años de aportes** → exceso de edad = 4 años → compensa **2 años de aportes** → 28 + 2 = 30 → **Elegible por compensación Art. 19** (confirmar cómputo exacto de meses en ANSES).
- Mujer de **63 años** con **27 años de aportes** → exceso de edad = 3 años → compensa **1,5 años** → 27 + 1,5 = 28,5 → **Todavía faltan ~1,5 años de aportes** (ver [[alternativas-sin-aportes]]).
- Varón de **65 años** con **29 años de aportes** → exceso = 0 → **Falta 1 año de aportes**.

## Qué queda fuera de esta regla
Regímenes especiales ([[ley-24016-docentes]], tareas insalubres/diferenciales), [[retiro-por-invalidez]] y juicios previsionales se derivan siempre a **ANSES (130)** o a un **abogado previsional**.

## Páginas relacionadas
- [[ley-24241]]
- [[alternativas-sin-aportes]]
- [[iniciar-jubilacion]]
- [[haber-minimo]]
