# NEXT-30-DAYS.md — Dr Anselmo

Plan concreto para los 30 días posteriores a Merry Shipmas. Sin humo: solo pasos medibles que mejoran la utilidad real para personas cerca de jubilarse en Argentina.

## Días 1–7: Cierre de validación jurídica y ciclo mensual de montos
- **Revisión previsional profesional:** validar regla por regla `fetch-agent/data/sample_anses_rules.json` (y renombrarlo definitivamente a `anses_rules.json`) junto a un abogado previsional o referente de ANSES para retirar la etiqueta «datos de ejemplo».
- **Actualización mensual de haberes (Decreto 274/2024):** automatizar una tarea programada (Luxor Sandbox / GitHub Action) que revise el Boletín Oficial el primer día hábil de cada mes, detecte la nueva resolución de ANSES (haber mínimo, PBU, PUAM y bases imponibles) y abra un PR con la actualización y sus tests en verde.
- **Confirmación de bonos mensuales:** agregar verificación automática del decreto mensual del bono extraordinario previsional con permalink directo al Boletín Oficial.

## Días 8–14: Más cobertura real para casos frecuentes
- **Prorrateo de aportes mixtos:** orientar con claridad a quienes combinan relación de dependencia, monotributo y autónomos (guía paso a paso de SICAM sin pedir Clave Fiscal).
- **Regímenes especiales frecuentes:** agregar guías verificadas en `knowledge/` para construcción (Ley 26.494), trabajadores rurales (Ley 26.727) y cajas provinciales principales (IPS Buenos Aires, Caja de Córdoba), manteniendo siempre la derivación a ANSES 130 o caja correspondiente cuando requiera cálculo fino.
- **Evaluaciones automáticas continuas (evals):** expandir la batería de casos borde a 50+ conversaciones reales anonimizadas midiendo exactitud normativa (100% en motor determinista), citas obligatorias y latencia p95 < 5 s.

## Días 15–21: Canal accesible para adultos mayores y sus familias
- **Flujo de voz / WhatsApp:** muchos adultos mayores prefieren mandar un audio o mensaje corto por WhatsApp antes que abrir una web; evaluar integración oficial manteniendo el principio de cero datos sensibles (ni CUIL, ni Clave de la Seguridad Social, ni fotos de DNI).
- **Checklist descargable:** generar una hoja imprimible en 1 página («Qué llevar a tu turno de ANSES») con la documentación exacta según el perfil del usuario (relación de dependencia, monotributo, Tareas de Cuidado).

## Días 22–30: Distribución comunitaria y métricas de impacto
- **Piloto con centros de jubilados y contadores:** probar Dr Anselmo con 3 centros de jubilados locales y recolectar fricciones de legibilidad y comprensión con usuarios de 60–75 años.
- **Tablero de transparencia pública:** publicar en el repo un resumen mensual con cantidad de consultas orientadas (agregadas, sin PII), fuentes actualizadas y fecha de última verificación normativa.

---

> **Principio permanente:** Dr Anselmo orienta con fuentes oficiales verificadas y nunca reemplaza a ANSES ni a un abogado previsional.
