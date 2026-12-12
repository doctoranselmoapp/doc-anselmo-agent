# Base de conocimiento de Dr Anselmo (landing/knowledge)

Fichas en castellano (Argentina) sobre jubilaciones y pensiones: requisitos, cálculo, trámites, regímenes especiales, cajas provinciales y profesionales, y estrategias. Es **orientación, no asesoramiento legal**.

## Formato de cada ficha
- Un archivo `.md` por tema, en esta carpeta (sin subcarpetas).
- Empieza con frontmatter YAML:
  - `id`: kebab-case, único (igual al nombre del archivo sin `.md`).
  - `titulo`: texto.
  - `ambito`: `nacional` | `provincial` | `caja-profesional` | `regimen-especial` | `estrategia` | `general`.
  - `aplica_a`: lista de profesiones o situaciones (ej. `[docentes, abogados, autonomos]`).
  - `provincias`: lista o `[todas]`.
  - `fuentes`: lista de URLs (todas las que se citan en el cuerpo).
  - `verificado`: fecha de la última verificación (AAAA-MM-DD).
  - `confianza`: `alta` | `media` | `baja`.
  - `notas_vigencia`: qué puede vencer o cambiar.
- Cuerpo en Markdown: un H1 y secciones H2 (a veces H3). **Cada sección H2 se entiende sola**, para poder partir el texto por encabezado (chunking) y recuperar cada parte por separado.
- Cada número, edad, porcentaje, ley o fecha lleva un link a su fuente en la misma sección.
- Lo que no se pudo confirmar dice **"A verificar"**.

## Cómo indexar
1. Leer `_index.json` (lista de archivos con id, titulo, ambito, aplica_a y provincias) o recorrer `*.md` salvo `README.md`.
2. Parsear el frontmatter (entre las dos primeras líneas `---`).
3. Partir el cuerpo por `## ` (H2). Cada chunk: `{id, titulo, seccion, texto, ambito, aplica_a, provincias, fuentes, verificado, confianza}`.
4. Filtrar por `aplica_a` y `provincias` según el perfil del usuario antes de rankear.
5. Mostrar siempre el link de la fuente y la fecha `verificado`. Si la fecha de la consulta es posterior al mes de los montos (ver `montos-vigentes`), avisar que pueden estar desactualizados.

## Fuentes
`fuentes.md` lista todas las fuentes oficiales y secundarias usadas.
