// Normalización de texto en español para la búsqueda léxica (sin embeddings).

const STOPWORDS = new Set(
  (
    'a al algo ante antes como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta este esto estos fue ha hay la las le les lo los mas me mi mis muy ni no nos o otra otro para pero por porque que quien se si sin sobre su sus tambien te tengo tenes tiene tu un una unas uno unos y ya yo vos soy estoy puedo quiero hace hacer'
  ).split(' '),
)

/** Minúsculas, sin acentos ni signos. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
}

/** Stemming liviano: saca plurales simples. */
function lightStem(term: string): string {
  if (term.length > 5 && term.endsWith('es')) return term.slice(0, -2)
  if (term.length > 4 && term.endsWith('s')) return term.slice(0, -1)
  return term
}

/** processTerm de MiniSearch: devuelve null para descartar el término. */
export function processTerm(term: string): string | null {
  const t = normalizeText(term).replace(/[^a-z0-9]/g, '')
  if (!t || t.length < 2 || STOPWORDS.has(t)) return null
  return lightStem(t)
}

export function tokenize(text: string): string[] {
  return text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}
