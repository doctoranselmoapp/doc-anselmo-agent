// Motores deterministas: cálculos personales que el modelo explica sin recalcular.
// Fuentes verificadas en research/facts/FINDINGS.md:
// - Tareas de cuidado (Decreto 475/2021): https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado
// - Moratoria Ley 24.476 (arts. 5-6): períodos 1/1/1955 a 30/9/1993, desde los 18 años.
// - Prorrata por reciprocidad: Res. SSS 363/81 arts. 3 y 6; Córdoba Ley 8024 arts. 17, 19 y 20.
// Todo recibe texto ya normalizado (minúsculas, sin acentos).

type Sexo = 'mujer' | 'varon'

const PALABRAS: Record<string, number> = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
}
const NUM = '(\\d{1,2}|un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)'
export function numero(s: string | undefined): number | undefined {
  if (!s) return
  const n = Number(s)
  return Number.isFinite(n) ? n : PALABRAS[s]
}
const fmt = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 })
export function aniosYMeses(anios: number) {
  const meses = Math.round(anios * 12)
  const a = Math.floor(meses / 12)
  const m = meses % 12
  return [a ? a + (a === 1 ? ' año' : ' años') : '', m ? m + (m === 1 ? ' mes' : ' meses') : ''].filter(Boolean).join(' y ') || '0 años'
}

// ---------------------------------------------------------------- Cuidados

export type HijosDeclarados = {
  total?: number
  adoptados: number
  discapacidad: number
  /** Hijos por los que cobró AUH. */
  auhHijos: number
  /** true: al menos 12 meses; false: menos; null: no lo dijo. */
  auh12: boolean | null
}

export function parsearHijos(t: string, totalDeclarado?: number): HijosDeclarados | undefined {
  const total = totalDeclarado ?? numero(t.match(new RegExp('\\b' + NUM + '\\s+hij[oa]s?\\b'))?.[1] ?? t.match(new RegExp('\\b(?:mama|madre)\\s+de\\s+' + NUM + '\\b'))?.[1])
  let adoptados = 0
  const pa = [
    new RegExp('\\b(?:a\\s+)?' + NUM + '\\s+(?:de\\s+(?:ellos|ellas)\\s+)?(?:(?:lo|la|los|las)\\s+)?(?:adopte|adoptamos)\\b'),
    new RegExp('\\badopt(?:e|amos)\\s+a\\s+' + NUM + '\\b'),
    new RegExp('\\b' + NUM + '\\s+(?:de\\s+(?:ellos|ellas)\\s+)?(?:(?:es|son)\\s+)?(?:adoptad[oa]s?|adoptiv[oa]s?)\\b'),
  ]
  for (const re of pa) {
    const m = t.match(re)
    if (m) { adoptados = numero(m[1]) ?? 0; break }
  }
  if (!adoptados && /\btodos (?:son )?adoptad|\btodas (?:son )?adoptad/.test(t) && total) adoptados = total
  if (!adoptados && /\bhij[oa] adoptiv[oa]|\bhij[oa] adoptad[oa]|\bmi adoptad[oa]\b/.test(t)) adoptados = 1
  let discapacidad = 0
  const md = t.match(new RegExp('\\b' + NUM + '\\s+(?:de\\s+(?:ellos|ellas)\\s+)?(?:hij[oa]s?\\s+)?(?:con|tiene|tienen)\\s+(?:una\\s+)?discapacidad'))
  if (md) discapacidad = numero(md[1]) ?? 0
  else if (/discapacidad|\bcud\b/.test(t) && /hij|nene|nena|chico|chica/.test(t) && !/\bno tiene(?:n)? discapacidad|sin discapacidad/.test(t)) discapacidad = 1
  let auhHijos = 0
  let auh12: boolean | null = null
  if (/\bauh\b|asignacion universal/.test(t) && !/\bnunca (?:cobre|tuve)\b[^.]*\bauh\b|\bno cobre\b[^.]*\bauh\b/.test(t)) {
    const por = t.match(new RegExp('(?:auh|asignacion universal(?: por hijo)?)\\s+(?:por|de)\\s+(?:mis\\s+|los\\s+|las\\s+)?' + NUM + '\\b'))
      ?? t.match(new RegExp('\\b(?:a|por)\\s+' + NUM + '\\s+(?:de\\s+(?:ellos|ellas)\\s+)?(?:le\\s+|les\\s+)?(?:cobre|cobraba|cobro)'))
    auhHijos = numero(por?.[1]) ?? 1
    const zona = t.slice(Math.max(0, t.search(/\bauh\b|asignacion universal/) - 60), t.search(/\bauh\b|asignacion universal/) + 80)
    const dur = zona.match(new RegExp(NUM + '\\s+(anos?|meses?)\\b'))
    if (dur) {
      const n = numero(dur[1]) ?? 0
      auh12 = dur[2].startsWith('mes') ? n >= 12 : n >= 1
    } else if (/mas de un ano|varios anos|anos/.test(zona)) auh12 = true
  }
  if (total == null && (adoptados || discapacidad || auhHijos) && /\bmi (?:hij[oa]|nene|nena)\b/.test(t) && !/\bmis hij/.test(t)) return { total: 1, adoptados: Math.min(adoptados, 1), discapacidad: Math.min(discapacidad, 1), auhHijos: Math.min(auhHijos, 1), auh12 }
  if (total == null && !adoptados && !discapacidad && !auhHijos) return
  if (total != null && (adoptados > total || discapacidad > total || auhHijos > total)) return
  return { total, adoptados, discapacidad, auhHijos, auh12 }
}

export function creditoCuidados(h: HijosDeclarados) {
  const total = h.total ?? Math.max(h.adoptados, h.discapacidad, h.auhHijos)
  const nacidos = Math.max(0, total - h.adoptados)
  const base = nacidos + 2 * h.adoptados
  const extraDiscapacidad = h.discapacidad
  const extraAuh = h.auh12 === false ? 0 : 2 * h.auhHijos
  return { total, nacidos, adoptados: h.adoptados, base, extraDiscapacidad, extraAuh, credito: base + extraDiscapacidad + extraAuh }
}

export function motorCuidados(p: { texto: string; sexo?: string; edad?: number; aniosAportes?: number; hijos?: number }): string | undefined {
  const t = p.texto
  if (p.sexo === 'varon' || /pension|fallec|viud/.test(t)) return
  if (!/hij|mama|madre|adopt|cuidado|auh/.test(t)) return
  if (p.sexo !== 'mujer' && !/mama|madre|adopt|cuidado|auh/.test(t) && !(/aport/.test(t) && /hij/.test(t))) return
  const h = parsearHijos(t, p.hijos)
  if (!h || !h.total) return
  const c = creditoCuidados(h)
  const partes = [c.nacidos + ' nacido' + (c.nacidos === 1 ? '' : 's') + ' con vida × 1 año = ' + c.nacidos]
  if (c.adoptados) partes.push(c.adoptados + ' adoptado' + (c.adoptados === 1 ? '' : 's') + ' × 2 años = ' + 2 * c.adoptados + ' (el adoptado cuenta 2 en total, no 1 + 2)')
  if (c.extraDiscapacidad) partes.push('adicional por ' + c.extraDiscapacidad + ' hijo' + (c.extraDiscapacidad === 1 ? '' : 's') + ' con discapacidad = +' + c.extraDiscapacidad)
  if (h.auhHijos && h.auh12 !== false) partes.push('adicional por AUH cobrada al menos 12 meses por ' + h.auhHijos + ' hijo' + (h.auhHijos === 1 ? '' : 's') + ' = +' + c.extraAuh + (h.auh12 === null ? ' (solo si la cobró 12 meses o más)' : ''))
  if (h.auh12 === false) partes.push('AUH cobrada menos de 12 meses: no suma adicional')
  const lineas = ['MOTOR CUIDADOS (reconocimiento por tareas de cuidado, Decreto 475/2021). Cálculo ya hecho, explicalo sin recalcular: ' + c.total + ' hijo' + (c.total === 1 ? '' : 's') + ' declarado' + (c.total === 1 ? '' : 's') + ': ' + partes.join('; ') + '. Crédito potencial: ' + c.credito + ' año' + (c.credito === 1 ? '' : 's') + ', sujeto a reconocimiento de ANSES.']
  lineas.push('Requisitos: mujer, 60 años o más, sin jubilación otorgada ni en trámite. Es compatible con la moratoria Ley 24.476.')
  if (!p.sexo) lineas.push('El sexo no está declarado: solo aplica si es mujer.')
  if (p.edad != null && p.edad < 60) lineas.push('Con ' + p.edad + ' años todavía no puede pedirlo: podrá solicitarlo al cumplir 60.')
  if (p.aniosAportes != null) {
    const comp = p.edad != null && p.edad > 60 ? (p.edad - 60) / 2 : 0
    const suma = p.aniosAportes + c.credito
    const falta = Math.max(0, 30 - suma - comp)
    lineas.push('Con ' + p.aniosAportes + ' años de aportes declarados + ' + c.credito + ' de cuidados = ' + suma + ' años' +
      (comp ? ' (+' + fmt(comp) + ' por compensación de edad excedente)' : '') + '. ' +
      (falta > 0 ? 'Faltarían ' + aniosYMeses(falta) + ' para los 30 años (se podrían buscar con nuevos aportes o con la moratoria Ley 24.476 si hay períodos anteriores a octubre de 1993).' : 'Alcanzaría los 30 años requeridos.'))
  }
  return lineas.join(' ')
}

// ---------------------------------------------------------------- Moratoria 24.476

const FIN_MORATORIA = 1993 + 9 / 12 // 30/9/1993

export function ventanaMoratoria(nacimiento: number, informal?: [number, number]) {
  // Año de nacimiento sin mes: se toma mitad de año y se aclara que es aproximado.
  const desde = Math.max(1955, nacimiento + 0.5 + 18)
  const maximo = Math.max(0, FIN_MORATORIA - desde)
  let periodo: { desde: number; hasta: number; anios: number } | undefined
  if (informal) {
    const a = Math.max(desde, informal[0])
    const b = Math.min(FIN_MORATORIA, informal[1])
    periodo = { desde: a, hasta: b, anios: Math.max(0, b - a) }
  }
  return { desde, hasta: FIN_MORATORIA, maximo, periodo }
}

function sexoMoratoria(t: string, sexo?: string): Sexo | undefined {
  if (/\bmi (?:esposo|marido|papa|padre|abuelo|hermano|suegro)\b/.test(t)) return 'varon'
  if (/\bmi (?:esposa|mujer|mama|madre|abuela|hermana|suegra)\b/.test(t)) return 'mujer'
  return sexo === 'mujer' || sexo === 'varon' ? sexo : undefined
}

export function motorMoratoria(p: { texto: string; sexo?: string; edad?: number; aniosAportes?: number; hoy?: Date }): string | undefined {
  const t = p.texto
  if (!/moratoria|24\.?476|comprar (?:los |esos |unos )?(?:anos|aportes)|regularizar|en negro|informal|sin aportes/.test(t)) return
  const anio = (p.hoy ?? new Date()).getFullYear()
  const nac = t.match(/\bnaci (?:en |el )?(?:[^.,;]{0,20}?)(19[2-9]\d)\b/)
  const tercero = /\bmi (?:esposo|marido|papa|padre|abuelo|hermano|suegro|esposa|mama|madre|abuela|hermana|suegra)\b/.test(t)
  const edadTercero = tercero ? numero(t.match(/\btiene\s+(\d{2})\b/)?.[1]) : undefined
  const edad = edadTercero ?? p.edad
  const nacimiento = nac ? Number(nac[1]) : edad != null ? anio - edad : undefined
  if (nacimiento == null || nacimiento < 1920) return
  const edadActual = edad ?? anio - nacimiento
  const sexo = sexoMoratoria(t, p.sexo)
  // Período informal: "desde los 20 hasta los 30", "de 1985 a 1995", "entre 1980 y 1990".
  let informal: [number, number] | undefined
  const porEdad = t.match(/\b(?:desde|de|entre)\s+los\s+(\d{2})\s+(?:anos\s+)?(?:hasta|a|y)\s+los\s+(\d{2})\b/)
  const porAnio = t.match(/\b(?:desde|de|entre)\s+(?:el\s+)?(19[5-9]\d|20[0-2]\d)\s+(?:hasta|a|y|al)\s+(?:el\s+)?(19[5-9]\d|20[0-2]\d)\b/)
  if (porEdad) informal = [nacimiento + 0.5 + Number(porEdad[1]), nacimiento + 0.5 + Number(porEdad[2])]
  else if (porAnio) informal = [Number(porAnio[1]), Number(porAnio[2]) + 1]
  const v = ventanaMoratoria(nacimiento, informal)
  const quien = tercero ? 'la persona' : 'vos'
  const lineas = ['MOTOR MORATORIA (Ley 24.476). Cálculo ya hecho, explicalo sin recalcular. Nacimiento ' + (nac ? 'en ' + nacimiento : 'aproximado en ' + nacimiento + ' (por la edad declarada, ' + edadActual + ' años)') +
    '. Solo se pueden regularizar meses sin aportes desde los 18 años' + (v.desde === 1955 ? ' (en este caso desde el 1/1/1955)' : ' (desde ' + Math.floor(v.desde) + ')') + ' hasta el 30/9/1993: como máximo unos ' + aniosYMeses(v.maximo) + ' en total, según el mes de nacimiento.']
  if (v.maximo === 0) lineas.push('Por la fecha de nacimiento no tiene períodos dentro de esa ventana: esta moratoria no le sirve.')
  if (v.periodo && informal) {
    const desdeTxt = porAnio ? porAnio[1] : String(Math.floor(informal[0]))
    const hastaTxt = porAnio ? porAnio[2] : String(Math.floor(informal[1]))
    lineas.push('Del período declarado (de ' + desdeTxt + ' a ' + hastaTxt + ') ' + (v.periodo.anios > 0
      ? 'entra en la ventana solo hasta ' + (informal[1] > FIN_MORATORIA ? 'septiembre de 1993' : hastaTxt) + ': aproximadamente ' + aniosYMeses(v.periodo.anios) + '.' + (informal[1] > FIN_MORATORIA ? ' Lo posterior a septiembre de 1993 no se puede regularizar con esta ley.' : '')
      : 'nada entra en la ventana.'))
  }
  if (sexo) {
    const edadMin = sexo === 'mujer' ? 60 : 65
    const declarada = numero(t.match(/\bme faltan?\s+(?:como\s+|unos\s+|casi\s+)?(\d{1,2}|un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+anos/)?.[1])
    const aportes = tercero ? numero(t.match(/\b(\d{1,2})\s+anos?\s*(?:de\s+aportes?|aportad|nomas|nada mas|solamente)/)?.[1]) : p.aniosAportes
    if (edadActual < edadMin) lineas.push('Requiere tener la edad jubilatoria (' + edadMin + '): todavía no la cumple.')
    if (aportes != null || declarada != null) {
      const comp = aportes != null ? Math.max(0, edadActual - edadMin) / 2 : 0
      const falta = aportes != null ? Math.max(0, 30 - aportes - comp) : declarada!
      const cubre = v.periodo && informal ? v.periodo.anios : v.maximo
      lineas.push((aportes != null ? 'Con ' + aportes + ' años de aportes' + (comp ? ' y ' + fmt(comp) + ' de compensación por edad excedente' : '') + ' faltan ' + aniosYMeses(falta) + ' para 30. ' : 'Declara que le faltan unos ' + aniosYMeses(falta) + '. ') +
        (falta === 0 ? 'No necesita moratoria para los años.' : cubre >= falta
          ? 'La ventana podría cubrirlos si esos meses no tienen aportes.'
          : 'Aun regularizando toda la ventana (' + aniosYMeses(cubre) + ') no alcanza: quedarían unos ' + aniosYMeses(falta - cubre) + ' sin cubrir' + (edadActual >= 65 ? '. Desde los 65, la alternativa sin años de aportes es la PUAM' : '') + '.'))
    }
  } else lineas.push('Sexo no declarado: la edad jubilatoria es 60 para mujeres y 65 para varones.')
  lineas.push('Además exige la evaluación socioeconómica de ANSES; no garantiza admisión.')
  return lineas.join(' ')
}

// ---------------------------------------------------------------- Prorrata mixta

export type Regimen = { id: string; nombre: string; caja: string; edad: Record<Sexo, number>; servicios: number; condicion?: string; /** Servicios exigidos si no se cumple la condición. */ serviciosSinCondicion?: number }

export const REGIMENES: Record<string, Regimen> = {
  anses: { id: 'anses', nombre: 'ANSES régimen general (Ley 24.241)', caja: 'ANSES', edad: { mujer: 60, varon: 65 }, servicios: 30 },
  anses_docente: { id: 'anses_docente', nombre: 'ANSES docente (Ley 24.016)', caja: 'ANSES', edad: { mujer: 57, varon: 60 }, servicios: 25, condicion: 'al menos 10 años frente a alumnos; si no, 30 años', serviciosSinCondicion: 30 },
  cordoba: { id: 'cordoba', nombre: 'Caja de Córdoba general (Ley 8024, art. 17)', caja: 'Caja de Córdoba', edad: { mujer: 60, varon: 65 }, servicios: 30 },
  cordoba_docente: { id: 'cordoba_docente', nombre: 'Caja de Córdoba docente (Ley 8024, art. 19)', caja: 'Caja de Córdoba', edad: { mujer: 57, varon: 60 }, servicios: 25, condicion: 'al menos 10 años frente a alumnos; si no, 30 años', serviciosSinCondicion: 30 },
  santafe: { id: 'santafe', nombre: 'Caja de Santa Fe general', caja: 'Caja de Santa Fe', edad: { mujer: 60, varon: 65 }, servicios: 30 },
  santafe_docente: { id: 'santafe_docente', nombre: 'Caja de Santa Fe docente', caja: 'Caja de Santa Fe', edad: { mujer: 57, varon: 60 }, servicios: 30 },
  ips: { id: 'ips', nombre: 'IPS bonaerense régimen general', caja: 'IPS bonaerense', edad: { mujer: 60, varon: 60 }, servicios: 35 },
}

export type Tramo = { anios: number; regimen: Regimen }

const DOCENTE = /docente|maestr[oa]|profesor|frente a alumnos|escuela/
export function parsearTramos(t: string): Tramo[] {
  const nums = [...t.matchAll(/(?<![\d.,])(\d{1,2})(?:[.,](\d))?(?![\d.,])/g)]
  const tramos: Tramo[] = []
  nums.forEach((m, i) => {
    const fin = i + 1 < nums.length ? nums[i + 1].index! : t.length
    const prev = t.slice(Math.max(0, m.index! - 12), m.index!)
    if (/\b(?:de|tengo|tiene|edad)\s*$/.test(prev) && !/\banos\s+(?:en|como|de aporte|aportad)/.test(t.slice(m.index!, fin))) {
      // "mujer de 58", "tengo 58" sin caja: edad
      if (!/caja|anses|ips|privad|comercio|docente|cordoba|santa fe/.test(t.slice(m.index!, fin))) return
    }
    const seg = t.slice(m.index! + m[0].length, fin).slice(0, 80)
    if (/^\s*(?:hijos?|meses|%|de edad)/.test(seg)) return
    const docente = DOCENTE.test(seg)
    let id: string | undefined
    if (/cordob/.test(seg)) id = docente ? 'cordoba_docente' : 'cordoba'
    else if (/santa ?fe|santafesin/.test(seg)) id = docente ? 'santafe_docente' : 'santafe'
    else if (/\bips\b|bonaerense|provincia de buenos aires/.test(seg)) id = docente ? undefined : 'ips'
    else if (/\banses\b|privad|comercio|relacion de dependencia|autonom|monotribut|en blanco|nacion\b|nacional/.test(seg)) id = docente && /docente|escuela|frente/.test(seg.split(/\banses\b/)[0] + seg) && !/comercio|privad|autonom|monotribut/.test(seg) ? 'anses_docente' : 'anses'
    if (!id) return
    const anios = Number(m[1] + (m[2] ? '.' + m[2] : ''))
    if (anios <= 0 || anios > 50) return
    tramos.push({ anios, regimen: REGIMENES[id] })
  })
  return tramos
}

export function prorrataMixta(tramos: Tramo[], sexo: Sexo) {
  const total = tramos.reduce((s, x) => s + x.anios, 0)
  const edad = tramos.reduce((s, x) => s + x.anios * x.regimen.edad[sexo], 0) / total
  const servicios = tramos.reduce((s, x) => s + x.anios * x.regimen.servicios, 0) / total
  return { total, edad, servicios }
}

export function motorProrrata(p: { texto: string; sexo?: string; edad?: number }): string | undefined {
  const tramos = parsearTramos(p.texto)
  if (tramos.length < 2) return
  if (new Set(tramos.map(x => x.regimen.id)).size < 2) return
  const sexos: Sexo[] = p.sexo === 'mujer' || p.sexo === 'varon' ? [p.sexo] : ['mujer', 'varon']
  const total = tramos.reduce((s, x) => s + x.anios, 0)
  const desc = tramos.map(x => x.anios + ' años en ' + x.regimen.nombre + ' (' + x.regimen.edad.mujer + ' mujeres / ' + x.regimen.edad.varon + ' varones, ' + x.regimen.servicios + ' años de servicios' + (x.regimen.condicion ? ', ' + x.regimen.condicion : '') + ')').join('; ')
  const lineas = ['MOTOR PRORRATA MIXTA (reciprocidad, Res. SSS 363/81 art. 6' + (tramos.some(x => x.regimen.caja === 'Caja de Córdoba') ? '; Ley 8024 arts. 19 y 20' : '') + '). Cálculo ya hecho, explicalo sin recalcular: ' + desc + '. La edad y los servicios exigidos se ponderan por los años en cada régimen.']
  for (const s of sexos) {
    const r = prorrataMixta(tramos, s)
    const cumpleServ = total >= r.servicios - 1e-9
    let linea = (sexos.length > 1 ? (s === 'mujer' ? 'Si es mujer' : 'Si es varón') + ': ' : '') + 'edad exigida aproximada ' + fmt(r.edad) + ' años y ' + fmt(r.servicios) + ' años de servicios; tiene ' + fmt(total) + ' (' + (cumpleServ ? 'alcanza' : 'faltan ' + aniosYMeses(r.servicios - total)) + ').'
    if (tramos.some(x => x.regimen.serviciosSinCondicion)) {
      const sin = prorrataMixta(tramos.map(x => x.regimen.serviciosSinCondicion ? { ...x, regimen: { ...x.regimen, servicios: x.regimen.serviciosSinCondicion } } : x), s)
      linea += total >= sin.servicios - 1e-9
        ? ' Sin 10 años frente a alumnos los servicios exigidos suben a ' + fmt(sin.servicios) + ' y también alcanza.'
        : ' Sin 10 años frente a alumnos los servicios exigidos suben a ' + fmt(sin.servicios) + ' y faltarían ' + aniosYMeses(sin.servicios - total) + '.'
    }
    if (p.edad != null) linea += p.edad >= r.edad - 1e-9 ? ' Con ' + p.edad + ' años cumpliría la edad prorrateada.' : ' Con ' + p.edad + ' años le faltarían unos ' + aniosYMeses(r.edad - p.edad) + ' para la edad prorrateada.'
    lineas.push(linea)
  }
  if (tramos.some(x => x.regimen.id.endsWith('docente'))) lineas.push('El régimen docente exige acreditar sus condiciones (por ejemplo años frente a alumnos); si no se cumplen, ese tramo se computa con las reglas generales.')
  const porCaja = new Map<string, number>()
  for (const x of tramos) porCaja.set(x.regimen.caja, (porCaja.get(x.regimen.caja) ?? 0) + x.anios)
  const conDiez = [...porCaja].filter(([, a]) => a >= 10).map(([c]) => c)
  if (porCaja.size > 1)
    lineas.push(conDiez.length > 1
      ? 'Caja otorgante: puede elegir entre ' + conDiez.join(' y ') + ' porque tiene al menos 10 años en cada una (Res. SSS 363/81 art. 3); conviene comparar el haber en cada una antes de iniciar.'
      : conDiez.length === 1 ? 'Caja otorgante: ' + conDiez[0] + ', la única con al menos 10 años.'
      : 'Caja otorgante: ninguna llega a 10 años, otorga la de más tiempo (' + [...porCaja].sort((a, b) => b[1] - a[1])[0][0] + ').')
  lineas.push('Es una estimación; la caja otorgante confirma el cómputo.')
  return lineas.join(' ')
}
