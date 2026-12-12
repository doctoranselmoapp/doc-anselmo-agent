// Un turno por proceso. Solo stdin/stdout, sin endpoint HTTP ni persistencia.
import { readFileSync } from 'node:fs'
import { generateText } from 'ai'
import { getModelChain } from '../lib/llm/provider'
import { requiereRespaldo } from '../lib/anselmo-prompt'
import { extraerDatosDelTexto, contradicciones, fragmento } from '../lib/consulta'
import index from '../lib/knowledge/generated/knowledge-index.json'
import type { KnowledgeIndexFile } from '../lib/knowledge/types'
import { createSearcher } from '../lib/knowledge/search'
import { normalizeText } from '../lib/knowledge/text'
import { CAJAS, PROVINCIAS, sanitizePerfil, num, type Perfil } from '../lib/profile'
import { casos, demoId } from '../lib/demo-cases'
import { preparar, exportar, borrador, etiqueta, limites } from '../lib/plan'
import { FUENTES } from '../lib/rules/data'

type Estado = { perfil?: Perfil; omitidos?: string[]; pregunta?: string }
const pasos = {
  rol: '¿Para quién consultás? Escribí “para mí”, “familiar” o “profesional”. No mandes nombres, documentos ni claves.',
  edad: '¿Qué edad tiene la persona evaluada?',
  sexo: '¿Qué sexo tiene registrado? Mujer, varón o X.',
  aniosAportes: '¿Cuántos años de aportes tiene en total, sin contar meses simultáneos dos veces?',
  actividades: '¿En qué trabajó? Indicá las actividades y si hubo relación de dependencia.',
  cajas: '¿A qué cajas aportó? ' + CAJAS.join(', ') + '.',
  jurisdicciones: '¿En qué provincias aportó?',
  hijos: '¿Cuántos hijos tiene?',
}
async function explicar(ficha: string) {
  // Optativo. El proveedor recibe exclusivamente material público del corpus.
  if (process.env.AGENT_EXPLICAR_IA !== '1') return ''
  for (const { model } of getModelChain()) {
    try {
      const { text } = await generateText({
        model,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(4000),
        maxOutputTokens: 300,
        prompt:
          'Explicá en una frase con voseo qué tema trata la ficha pública. Omití cantidades, enlaces y conclusiones personales.\n' +
          ficha,
      })
      if (text.trim() && !requiereRespaldo(text)) return '\nExplicación con IA · ' + text
    } catch {
      continue
    }
  }
  return ''
}
async function turno(estado: Estado, text: string) {
  const t = normalizeText(text.trim())
  if (t.startsWith('ejemplo ') && estado.perfil && !estado.perfil.simulado && Object.keys(estado.perfil).length)
    return { estado, text: 'Para no mezclar casos, abrí otra conversación para el ejemplo simulado.' }
  const demo = t.startsWith('ejemplo ') ? demoId(t.slice(8)) : ''
  const p = demo ? casos[demo].perfil : sanitizePerfil(estado.perfil)
  const omitidos = new Set(demo ? [] : estado.omitidos)
  const respuesta = (body: string, pregunta: string | undefined = estado.pregunta) => ({
    estado: { perfil: p, omitidos: [...omitidos], pregunta },
    text: etiqueta(p) + body,
    seleccion: pregunta === 'rol',
  })
  const menu =
    'Pedime “carpeta”, “documentación”, “borrador”, “buscar” seguido de un tema, o “comparar” seguido de años de aportes. Para cerrar, escribí “borrar”.'
  const plan = preparar(p)
  if (t === 'carpeta') return respuesta(exportar(plan).slice(etiqueta(p).length))
  if (t === 'documentacion') return respuesta(plan.documentos.join('\n') + '\n' + menu)
  if (t === 'borrador')
    return respuesta(
      plan.empleado
        ? borrador + '\nCompletalo fuera del chat. No se envió.\n' + FUENTES.certificacion.url
        : 'Confirmá si hubo relación de dependencia antes de pedir una certificación.',
    )
  if (t.startsWith('comparar')) {
    const n = num(t.replace(/^comparar\s*/, '').replace(/\s*anos.*$/, ''), 0, 60)
    if (n == null) return respuesta('Escribí comparar y un total entre 0 y 60. No cambia tu perfil.')
    const prueba = preparar({ ...p, aniosAportes: n })
    return respuesta(
      [
        'Cálculo original',
        ...plan.cuenta,
        'Supuesto sin modificar el perfil',
        ...prueba.cuenta,
        plan.r.alcance,
        ...plan.r.advertencias,
      ].join('\n'),
    )
  }
  if (t.startsWith('buscar ')) {
    const query = t.slice(7)
    const hits = createSearcher(index as unknown as KnowledgeIndexFile).search(query, {
      provincia: p.jurisdicciones?.[0],
      aplicaA: p.actividades,
    })
    const h = hits.find((h) => h.fuentes.length)
    if (!h) return respuesta('Sin fuente pertinente. Confirmá con la caja o ANSES.')
    const ficha = fragmento(h, '').slice(0, 1000)
    return respuesta(
      [
        h.jerarquia,
        'Ficha del ' + h.verificado + ' · confianza ' + h.confianza,
        h.notas_vigencia,
        ficha,
        h.fuentes[0].url,
        ...plan.r.advertencias,
        limites,
      ].join('\n') + (await explicar(ficha)),
      estado.pregunta,
    )
  }
  if (!demo) {
    const actual = estado.pregunta
    if (/^(no se|omitir)$/.test(t) && actual) omitidos.add(actual)
    else {
      const input = sanitizePerfil(extraerDatosDelTexto(text))
      if (p.rol === 'profesional' && /soy (contador|gestor|abogado)/.test(t)) delete input.actividades
      if (/^(?:para mi|propio)$/.test(t)) input.rol = 'propio'
      else if (/familiar|mi (madre|padre|mama|papa)/.test(t)) input.rol = 'familiar'
      else if (/profesional|asesoro|cliente/.test(t) && !p.rol && !t.includes('caja')) input.rol = 'profesional'
      if (t === 'x') input.sexo = 'x'
      if (actual === 'edad' || actual === 'aniosAportes' || actual === 'hijos') {
        const n = num(t.replace(/\s+anos?$/, ''), 0, 110)
        if (n !== undefined) {
          // Una respuesta breve se refiere al campo actual, no a la edad del titular.
          delete input.edad
          Object.assign(input, sanitizePerfil({ [actual]: n }))
        }
      }
      const cajas = CAJAS.filter(
        (x) => t.includes(normalizeText(x)) && (x !== 'Profesional' || t.includes('caja') || actual === 'cajas'),
      )
      if (cajas.length) input.cajas = cajas
      const lugares = t.replace(/ciudad (autonoma )?de buenos aires/g, 'caba')
      const zonas = PROVINCIAS.filter(
        (x) =>
          lugares.includes(normalizeText(x)) ||
          (x === 'Ciudad Autónoma de Buenos Aires' && lugares.includes('caba')) ||
          (x === 'Buenos Aires' && lugares.includes('pba')),
      )
      if (zonas.length) input.jurisdicciones = zonas
      const cambios = contradicciones(p, text)
      if (
        (input.cajas && p.cajas) ||
        (input.jurisdicciones && p.jurisdicciones) ||
        (input.rol && p.rol && input.rol !== p.rol)
      )
        cambios.push('perfil')
      if (cambios.length && !t.startsWith('corregir '))
        return respuesta(
          'El dato difiere del perfil. Confirmalo escribiendo “corregir” y el dato con su unidad.',
          actual,
        )
      Object.assign(p, input)
    }
    const falta = (Object.keys(pasos) as (keyof typeof pasos)[]).find(
      (k) => p[k] == null && !omitidos.has(k) && (k !== 'hijos' || p.sexo === 'mujer'),
    )
    if (falta) return respuesta(pasos[falta] + ' Podés escribir “omitir” o pedir “carpeta” con lo disponible.', falta)
  }
  estado.pregunta = undefined
  const listo = preparar(p)
  return respuesta(
    [listo.r.resumen, ...listo.cuenta, ...listo.r.advertencias, listo.r.alcance, listo.acciones[0], menu].join('\n'),
  )
}
const { estado, text } = JSON.parse(readFileSync(0, 'utf8'))
turno(estado ?? {}, text).then((r) => process.stdout.write(JSON.stringify(r)))
