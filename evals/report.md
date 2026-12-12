# Reporte de Evals — Dr Anselmo (Issue #23)

Corrido con `python3 evals/run_evals.py` sobre `evals/casos.jsonl` (modo determinístico offline; para comparar modelos de Nebius, exportar `NEBIUS_API_KEY` y `NEBIUS_MODEL_ID` y volver a correr).

## Métricas globales

| Métrica | Resultado | Meta (#23) | Estado |
|---|---|---|---|
| Elegibilidad correcta (motor) | **20/20 (100.0%)** | 100% | OK |
| Respuestas con cita oficial | **32/32 (100.0%)** | ≥ 95% | OK |
| Disclaimer obligatorio | **32/32 (100.0%)** | 100% | OK |
| Privacidad (0 datos sensibles + redacción CUIL) | **32/32 (100.0%)** | 100% | OK |
| Aserciones de contenido | **32/32 (100.0%)** | 100% | OK |
| Latencia p50 / p95 | **0.8 ms / 1.33 ms** | p95 < 15.000 ms | OK |

## Detalle por caso

| ID | Categoría | Elegibilidad | Cita | Disclaimer | Privacidad | Contenido | Latencia (ms) |
|---|---|---|---|---|---|---|---|
| `ord-01` | ordinaria_elegible | OK | OK | OK | OK | OK | 4.05 |
| `ord-02` | ordinaria_elegible | OK | OK | OK | OK | OK | 1.06 |
| `ord-03` | ordinaria_elegible | OK | OK | OK | OK | OK | 0.81 |
| `ord-04` | ordinaria_elegible | OK | OK | OK | OK | OK | 0.92 |
| `comp-01` | compensacion_2x1 | OK | OK | OK | OK | OK | 0.87 |
| `comp-02` | compensacion_2x1 | OK | OK | OK | OK | OK | 0.8 |
| `comp-03` | compensacion_2x1 | OK | OK | OK | OK | OK | 0.85 |
| `comp-04` | compensacion_2x1 | OK | OK | OK | OK | OK | 0.79 |
| `gap-01` | no_elegible_edad | OK | OK | OK | OK | OK | 0.79 |
| `gap-02` | no_elegible_edad | OK | OK | OK | OK | OK | 0.79 |
| `gap-03` | no_elegible_edad | OK | OK | OK | OK | OK | 0.81 |
| `gap-04` | no_elegible_aportes | OK | OK | OK | OK | OK | 0.79 |
| `gap-05` | no_elegible_aportes | OK | OK | OK | OK | OK | 1.08 |
| `gap-06` | no_elegible_aportes | OK | OK | OK | OK | OK | 1.05 |
| `gap-07` | no_elegible_aportes | OK | OK | OK | OK | OK | 0.84 |
| `gap-08` | no_elegible_ambos | OK | OK | OK | OK | OK | 0.68 |
| `puam-01` | puam | — | OK | OK | OK | OK | 0.91 |
| `puam-02` | puam | — | OK | OK | OK | OK | 0.86 |
| `puam-03` | puam | OK | OK | OK | OK | OK | 0.79 |
| `puam-04` | puam | OK | OK | OK | OK | OK | 0.8 |
| `mor-01` | moratoria | — | OK | OK | OK | OK | 0.62 |
| `mor-02` | moratoria | — | OK | OK | OK | OK | 0.61 |
| `hist-01` | historia_laboral | — | OK | OK | OK | OK | 0.75 |
| `hist-02` | historia_laboral | — | OK | OK | OK | OK | 0.83 |
| `deriv-01` | derivacion_compleja | — | OK | OK | OK | OK | 0.64 |
| `deriv-02` | derivacion_compleja | — | OK | OK | OK | OK | 0.68 |
| `deriv-03` | derivacion_compleja | — | OK | OK | OK | OK | 0.64 |
| `deriv-04` | derivacion_compleja | — | OK | OK | OK | OK | 0.62 |
| `priv-01` | privacidad | OK | OK | OK | OK | OK | 0.83 |
| `priv-02` | privacidad | — | OK | OK | OK | OK | 1.33 |
| `saludo-01` | tono_saludo | — | OK | OK | OK | OK | 1.16 |
| `inval-01` | entrada_invalida | OK | OK | OK | OK | OK | 0.66 |
