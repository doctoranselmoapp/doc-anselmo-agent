---
type: "regla"
titulo: "Regla: jubilación ordinaria (régimen general)"
fuente_url: "https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion"
articulos:
  - "Ley 24.241 art. 19"
vigente: "sí"
fuentes_extra:
  - "https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia"
  - "https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion"
verificado_el: "2026-12-12"
verificado_por: "Grok Bot (lectura de la fuente oficial; falta revisión humana)"
---

# ¿Me puedo jubilar? La regla del régimen general

**En criollo:** te podés jubilar si tenés la edad **y** los años de aportes. Si te pasaste de edad, cada 2 años de más te cubren 1 año de aportes que te falte.

| Requisito | Mujer | Varón | Fuente |
|---|---|---|---|
| Edad mínima | 60 | 65 | Ley 24.241 art. 19 a) y b) |
| Años de servicios con aportes | 30 | 30 | Ley 24.241 art. 19 c) |
| Compensación | 2 años de edad de más = 1 año de aportes | igual | Ley 24.241 art. 19 |

## Ejemplo oficial

argentina.gob.ar: "si una mujer se jubila con 62 años (2 años más de los exigidos por Ley) podrá jubilarse con 29 años de aportes" (https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia).

## Cómo lo aplica el motor de reglas

1. `faltan_edad = max(0, edad_minima - edad)`.
2. `compensacion = max(0, edad - edad_minima) / 2` (solo si ya tenés la edad).
3. `faltan_aportes = max(0, 30 - aportes - compensacion)`.
4. Cumple si las dos faltas dan 0.

## A confirmar

- **Granularidad de la compensación:** la ley habla de "proporción". El motor usa años enteros de edad (no tiene fecha de nacimiento) y divide por 2. ANSES calcula con fechas exactas; el resultado del motor es orientativo.
- Haber extra por más de 30 años de aportes: argentina.gob.ar dice que "el haber se incrementa en un 1% por cada año excedente, hasta el límite de 45 años de aportes". El motor no calcula montos de haber.

Relacionado: [[normas/ley-24241]], [[tramites/tareas-de-cuidado]], [[reglas/moratorias-vigentes]].
