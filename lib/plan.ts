import { describePerfil, type Perfil } from './profile'
import { evaluarRequisitosGenerales } from './rules/engine'
import { desglose } from './rules/scenarios'
import { anios } from './rules/format'
import { type Fuente } from './rules/data'
import catalogo from './knowledge/generated/sources.json'
import { coincidencia, origen, tema } from './knowledge/relevance'
import type { KnowledgeSource } from './knowledge/types'

export const limites =
  'Orientación general. Dr Anselmo no hace trámites ni reemplaza a ANSES, a tu caja o a un profesional. Confirmá los requisitos vigentes.'
export const borrador =
  '[Lugar y fecha]\nA [empleador o área de Personal]\nSolicito la certificación de servicios y remuneraciones correspondiente al período [desde – hasta] en [establecimiento]. Agradeceré que me indiquen cómo retirarla y si necesitan información adicional.\nSaludos,\n[Firma y contacto]'
export const etiqueta = (p: Perfil) => (p.simulado ? 'Caso simulado · ' : '')
export function referencia(f: KnowledgeSource) {
  return [
    origen(f),
    f.verificado ? 'Ficha del ' + f.verificado : 'Sin fecha de ficha',
    f.confianza ? 'confianza ' + f.confianza : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
function fuentesCaso(p: Perfil, base: Fuente[]) {
  const q = tema([...(p.actividades ?? []), ...(p.jurisdicciones ?? [])].join(' '))
  const docs = new Set<string>()
  const result: KnowledgeSource[] = []
  const add = (f: Fuente, c?: (typeof catalogo)[number]) => {
    if (result.some((x) => x.url === f.url)) return
    result.push({
      ...f,
      verificado: c?.verificado,
      confianza: c?.confianza,
      notas_vigencia: c?.notas_vigencia,
      pendiente: c?.pendiente,
    })
  }
  if (p.jurisdicciones?.length) {
    if (q.includes('profesional')) docs.add('cajas-profesionales')
    if (q.includes('docente') || p.cajas?.includes('Provincial')) docs.add('cajas-provinciales')
  }
  if ((p.cajas?.length ?? 0) > 1) docs.add('reciprocidad-y-computo-de-servicios')
  if (q.includes('construccion')) docs.add('construccion')
  if (q.includes('diferencial')) docs.add('tareas-penosas-e-insalubres')
  if (q.includes('docente')) docs.add('docentes')
  if (p.exterior === 'si' || p.cajas?.includes('Exterior') || q.includes('exterior'))
    docs.add('convenios-internacionales')
  if (/autonomo|monotributo/.test(q)) docs.add('autonomos-y-monotributistas')
  for (const doc of docs) {
    const local = doc === 'cajas-profesionales' || doc === 'cajas-provinciales'
    const zonas = local ? (p.jurisdicciones ?? []) : ['']
    for (const zona of zonas) {
      const query = local ? tema([...(p.actividades ?? []), zona].join(' ')) : q
      const matches = catalogo.filter((c) => c.doc === doc && coincidencia(doc, c.seccion, query))
      const c = matches.find((c) => /Requisitos/.test(c.seccion)) ?? matches[0]
      if (c) add(c.fuentes[0], c)
    }
  }
  for (const f of base)
    add(
      f,
      catalogo.find((c) => c.fuentes.some((s) => s.url === f.url)),
    )
  return result
}
export function preparar(p: Perfil, fecha = new Date()) {
  const r = evaluarRequisitosGenerales(p)
  const empleado = p.actividades?.some(
    (a) => a === 'relacion_dependencia' || a.startsWith('empleado_publico') || a === 'casas_particulares',
  )
  const docente = p.actividades?.includes('docente')
  const especial = !!(r.regimenesEspeciales.length || r.advertencias.length || p.cajas?.some((c) => c !== 'ANSES'))
  const acciones: string[] = []
  const documentos = ['Historia Laboral de Mi ANSES o constancia de la caja']
  const preguntas = ['¿Qué períodos figuran reconocidos y cómo acredito los que faltan?']
  const pendientes = [...r.datosFaltantes]
  const fuentes = fuentesCaso(p, r.fuentes)
  if (!p.cajas?.length || especial) {
    acciones.push(
      'Identificá en los recibos a qué caja fue cada aporte. Consultá qué organismo debe evaluar el caso.',
    )
    preguntas.push('¿Qué régimen corresponde y cómo se computan los períodos simultáneos?')
    documentos.push('Detalle por caja con fechas de inicio y fin')
    if (especial) pendientes.push('régimen aplicable y períodos que acepta cada organismo')
  }
  if (docente) {
    documentos.push('Certificación docente con tiempo al frente de alumnos por jurisdicción')
    preguntas.push('¿Qué servicios al frente de alumnos reconoce cada jurisdicción?')
  }
  if (
    (p.cajas?.includes('Provincial') || p.cajas?.includes('Municipal')) &&
    !fuentes.some((f) =>
      catalogo.some((c) => c.doc === 'cajas-provinciales' && c.fuentes.some((s) => s.url === f.url)),
    )
  )
    pendientes.push('sin fuente local específica, confirmá las condiciones en la caja')
  if (
    (p.cajas?.includes('Profesional') || p.actividades?.some((a) => a.startsWith('profesional_'))) &&
    !fuentes.some((f) =>
      catalogo.some((c) => c.doc === 'cajas-profesionales' && c.fuentes.some((s) => s.url === f.url)),
    )
  )
    pendientes.push('sin fuente específica para esta caja profesional, confirmá su reglamento')
  acciones.push('Revisá la Historia Laboral en Mi ANSES. Compará mes por mes con los comprobantes disponibles.')
  if (p.sexo === 'mujer' && p.hijos === undefined && r.diferenciaInicial)
    pendientes.push('si hubo tareas de cuidado que se puedan reconocer')
  if (p.pendientes === 'si' || r.faltanAniosAportes) {
    pendientes.push('períodos sin registrar o con aportes incompletos')
    acciones.push('Marcá las fechas que faltan y reuní constancias antes de consultar.')
  }
  if (empleado) {
    documentos.push('Recibos de sueldo y certificaciones de servicios')
    acciones.push('Pedí las certificaciones pendientes a cada empleador.')
  }
  if (p.exterior === 'si' || p.actividades?.includes('aportes_exterior') || p.cajas?.includes('Exterior')) {
    preguntas.push('¿Hay convenio con el país donde se trabajó?')
    documentos.push('Constancias de aportes en el exterior')
  }
  if (p.actividades?.some((a) => a === 'monotributo' || a === 'autonomo'))
    documentos.push('Constancias de inscripción y pagos de aportes')
  if (r.tareasDeCuidado) {
    documentos.push('Partidas de nacimiento y constancias de adopción, si corresponden')
    preguntas.push('¿Corresponde reconocer años por tareas de cuidado?')
    acciones.push('Verificá los vínculos familiares registrados en Mi ANSES.')
  }
  if (p.sigueTrabajando === 'si' || p.objetivos?.includes('seguir_trabajando'))
    preguntas.push('¿Qué incompatibilidades hay si continúa la actividad?')
  if (p.objetivos?.includes('puam') || r.alternativas.some((a) => a.id === 'puam'))
    preguntas.push('¿Qué condiciones y evaluación exige la PUAM en este caso?')
  acciones.push('Llevá esta carpeta a una consulta con la caja, ANSES o un profesional para validar el cálculo.')
  const opciones = [
    ...r.regimenesEspeciales.map((e) => e.nombre + ' · ' + e.requisitos + ' ' + e.nota),
    ...r.alternativas.map((a) => a.titulo + ' · ' + a.detalle),
  ]
  if (!opciones.length)
    opciones.push(
      especial
        ? 'Consultá si corresponde un régimen propio o el reconocimiento entre cajas.'
        : 'Verificá con ANSES los servicios acreditados antes de decidir cómo seguir.',
    )
  const datos = describePerfil({ ...p, simulado: false }) || 'Sin datos declarados'
  const cuenta = desglose(r)
  const resumen = [
    etiqueta(p) + 'Dr Anselmo · ' + r.resumen,
    r.alcance,
    ...r.advertencias,
    cuenta[0],
    acciones[0],
    limites,
  ].join('\n')
  return {
    p,
    r,
    fecha: fecha.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }),
    datos,
    acciones,
    documentos,
    preguntas,
    pendientes,
    opciones,
    fuentes,
    cuenta,
    resumen,
    empleado,
  }
}
export type Plan = ReturnType<typeof preparar>
export function exportar(plan: Plan, listos: string[] = []) {
  const { p, r, acciones, documentos, preguntas, pendientes, opciones, fuentes, cuenta } = plan
  return [
    etiqueta(p) + 'Dr Anselmo · Mi carpeta previsional · ' + plan.fecha,
    plan.datos,
    r.alcance,
    r.resumen,
    'Edad declarada y mínima · ' + anios(p.edad) + ' / ' + anios(r.edadMinima),
    'Aportes declarados y requisito · ' + anios(r.aportesDeclarados) + ' / ' + anios(r.aportesRequeridos),
    ...cuenta,
    'Qué falta confirmar',
    ...pendientes,
    ...r.advertencias,
    'Alternativas y condiciones',
    ...opciones,
    'Próximos pasos',
    ...acciones.map((a, i) => i + 1 + '. ' + a),
    'Documentación',
    ...documentos.map((d) => (listos.includes(d) ? '[x] ' : '[ ] ') + d),
    'Preguntas',
    ...preguntas,
    'Fuentes del corpus',
    ...fuentes.map((f) => f.titulo + ' · ' + referencia(f) + ' ' + f.url),
    limites,
  ].join('\n')
}
