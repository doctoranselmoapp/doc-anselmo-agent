---
type: "inventario"
titulo: "Inventario de fuentes oficiales de Dr Anselmo"
fuente_url: "https://www.argentina.gob.ar/normativa"
articulos:
  - "ver tabla"
vigente: "sí"
verificado_el: "2026-12-12"
verificado_por: "Grok Bot (lectura de la fuente oficial; falta revisión humana)"
---

# Fuentes oficiales

Todo lo que dice Dr Anselmo tiene que salir de esta lista. **Nada de blogs ni medios como fuente de reglas**: sirven, como mucho, para encontrar la norma oficial.

- **Fecha de consulta:** 2026-12-12 (hora de Argentina). Todas las URLs devolvieron HTTP 200 ese día (ver la nota de anses.gob.ar). Se vuelven a chequear con `python3 scripts/check_sources.py`.
- Las páginas de anses.gob.ar arman el contenido con JavaScript y a veces responden 403 a scripts. El 2026-12-12 cargaron (HTTP 200) y se leyeron renderizadas. Para volver a chequearlas, abrilas en un navegador.
- InfoLEG anduvo bien en esta consulta. Si tarda, usar el espejo de argentina.gob.ar/normativa.

## Tabla

| Tema | URL | Tipo | Estado 2026-12-12 | Qué dato sale de acá | Página del corpus |
|---|---|---|---|---|---|
| Requisitos y documentación para iniciar la jubilación | https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion | ANSES (trámite) | OK (HTTP 200) | 60/65 años y 30 de aportes; DNI, formulario P.S. 6.18, historia laboral; paso a paso | [[tramites/iniciar-jubilacion]] |
| Jubilación en relación de dependencia | https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia | argentina.gob.ar (trámite) | OK (HTTP 200) | Compensación 2 años de edad = 1 de aportes (ejemplo: mujer de 62 con 29 años); +1% por año de aportes por encima de 30 hasta 45; caja donde más aportaste | [[reglas/jubilacion-ordinaria]] |
| Ley 24.241, texto actualizado | https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion | Norma (argentina.gob.ar) | OK (HTTP 200) | Art. 19 (edades, 30 años, compensación); art. 22 bis; art. 32 y Anexo (movilidad DNU 274/2024); art. 125 | [[normas/ley-24241]] |
| Ley 24.241 en InfoLEG (espejo) | https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm | Norma (InfoLEG) | OK (HTTP 200) | Mismo texto del art. 19 (control cruzado) | [[normas/ley-24241]] |
| Ley 27.705, texto original | https://www.argentina.gob.ar/normativa/nacional/ley-27705-380615/texto | Norma (argentina.gob.ar) | OK (HTTP 200) | Arts. 2 a 6, 12 y 16: Unidad de Pago y Unidad de Cancelación; plazo de 2 años (art. 4) | [[normas/ley-27705]] |
| Ley 27.705 en el Boletín Oficial | https://www.boletinoficial.gob.ar/detalleAviso/primera/282567/20230314 | Boletín Oficial | OK (HTTP 200) | Publicación del 14/03/2023 | [[normas/ley-27705]] |
| Normas que modifican la Ley 27.705 | https://www.argentina.gob.ar/normativa/nacional/ley-27705-380615/normas-modifican | Norma (argentina.gob.ar) | OK (HTTP 200) | 7 normas complementarias; ninguna prórroga | [[normas/ley-27705]] |
| Res. ANSES 76/2023 (normas complementarias Ley 27.705) | https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto | Norma (argentina.gob.ar) | OK (HTTP 200) | Anexo punto 8: la Unidad de Pago finaliza el 23/03/2025 inclusive | [[normas/ley-27705]] |
| Moratorias previsionales (ANSES) | https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales | ANSES | OK (HTTP 200) | Única moratoria vigente: Ley 24.476, períodos 01/01/1955 a 30/09/1993 desde los 18 años, evaluación socioeconómica, hasta 60 cuotas | [[normas/ley-24476-moratoria]] |
| Ley 24.476, texto actualizado | https://www.argentina.gob.ar/normativa/nacional/ley-24476-30341/actualizacion | Norma (argentina.gob.ar) | OK (HTTP 200) | Art. 5: deudas devengadas hasta el 30/09/1993 | [[normas/ley-24476-moratoria]] |
| Ley 27.260, texto actualizado (PUAM) | https://www.argentina.gob.ar/normativa/nacional/ley-27260-263691/actualizacion | Norma (argentina.gob.ar) | OK (HTTP 200) | Art. 13 requisitos; art. 14: 80% del haber mínimo; art. 16 (Ley 27.467): incompatible con trabajar salvo monotributo social; art. 21: 60 cuotas de la 24.476 | [[normas/ley-27260-puam]] |
| Ley 27.260 en InfoLEG (texto original) | https://servicios.infoleg.gob.ar/infolegInternet/anexos/260000-264999/263691/norma.htm | Norma (InfoLEG) | OK (HTTP 200) | Texto original. Ojo: art. 16 original (compatible con trabajar) ya fue sustituido | [[normas/ley-27260-puam]] |
| PUAM: trámite | https://www.argentina.gob.ar/servicio/tramitar-la-pension-universal-para-adulto-mayor-puam | argentina.gob.ar (trámite) | OK (HTTP 200) | Requisitos, renuncia a otra prestación, PAMI y asignaciones | [[normas/ley-27260-puam]] |
| PUAM: Derecho Fácil | https://www.argentina.gob.ar/justicia/derechofacil/leysimple/pension-universal-para-el-adulto-mayor | argentina.gob.ar (divulgación) | OK (HTTP 200) | Evaluación socioeconómica y patrimonial; vitalicia; inembargable salvo alimentos | [[normas/ley-27260-puam]] |
| Res. ANSES 327/2026 en el Boletín Oficial | https://www.boletinoficial.gob.ar/detalleAviso/primera/351086/20261201 | Boletín Oficial | OK (HTTP 200) | Haber mínimo $ 453.796,70; máximo $ 3.053.622,04; PBU $ 207.591,27; PUAM $ 363.037,36; bases imponibles; movilidad 2,17% (diciembre de 2026) | [[montos/haber-minimo]] |
| Res. ANSES 327/2026, resumen | https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-327-2026-432767 | Norma (argentina.gob.ar) | OK (HTTP 200) | Confirma el haber mínimo de diciembre de 2026 | [[montos/haber-minimo]] |
| Decreto 1432/2026: bono extraordinario | https://www.boletinoficial.gob.ar/detalleAviso/primera/351018/20261130 | Boletín Oficial | OK (HTTP 200) | Bono de hasta $ 70.000 en diciembre de 2026 (jubilaciones, PUAM y no contributivas) | [[montos/bono-extraordinario]] |
| Tareas de cuidado | https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado | argentina.gob.ar (trámite) | OK (HTTP 200) | 1 año por hijo, 2 por adoptado, +1 por discapacidad, +2 con AUH; combinable con la Ley 24.476 | [[tramites/tareas-de-cuidado]] |
| Consultar historia laboral | https://www.argentina.gob.ar/servicio/consultar-tu-historia-laboral | argentina.gob.ar (trámite) | OK (HTTP 200) | Cómo ver tus aportes; es informativo, se certifica con Reconocimiento de Servicios | [[tramites/historia-laboral]] |
| Jubilación por actividades especiales | https://www.argentina.gob.ar/servicio/obtener-una-jubilacion-por-actividades-especiales | argentina.gob.ar (trámite) | OK (HTTP 200) | Edades y años de docentes, construcción, rurales, etc. | [[regimenes/actividades-especiales]] |
| Retiro por invalidez | https://www.argentina.gob.ar/servicio/obtener-el-retiro-por-invalidez | argentina.gob.ar (trámite) | OK (HTTP 200) | 66% de incapacidad, aportante regular o irregular con derecho, formulario PS.6.284 | [[tramites/retiro-por-invalidez]] |
| Mi ANSES | https://www.anses.gob.ar/mi-anses | ANSES | OK (HTTP 200) | Puerta de entrada a historia laboral y turnos (página con JavaScript) | [[tramites/iniciar-jubilacion]] |
| Boletín Oficial (novedades) | https://www.boletinoficial.gob.ar/ | Boletín Oficial | OK (HTTP 200) | Dónde buscar cada mes la nueva resolución de haberes y los bonos | [[montos/haber-minimo]] |

## Vigencia de la moratoria de la Ley 27.705 (confirmado)

- **Cerrada.** La Unidad de Pago de Deuda Previsional "finalizará el día 23 de marzo de 2025, inclusive" (Res. ANSES 76/2023, Anexo, punto 8: https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto).
- No aparece ninguna prórroga en la lista oficial de normas que la modifican (https://www.argentina.gob.ar/normativa/nacional/ley-27705-380615/normas-modifican).
- ANSES hoy muestra como vigente solo la moratoria de la **Ley 24.476** (https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales).
- **A confirmar:** si la Unidad de Cancelación para trabajadores en actividad (Cap. III de la Ley 27.705) sigue abierta. Ver [[normas/ley-27705]].

## Lo que falta o queda a confirmar

- Régimen de autónomos y monotributo: no encontramos una página oficial de trámite propia (la URL que probamos dio 404). Por ahora se cubre con [[tramites/iniciar-jubilacion]] y [[normas/ley-24241]].
- Detalle fino de cada régimen especial (normas propias).
- Parámetros de la evaluación socioeconómica de la Ley 24.476.
- Montos: valen para **diciembre de 2026**. Cada mes hay una resolución nueva de ANSES y, si hay bono, un decreto nuevo.
- Nada de esto lo revisó todavía un abogado previsional ni alguien de ANSES.
