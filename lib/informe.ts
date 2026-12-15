import type { Plan } from './plan'
import { anios } from './rules/format'

export type Opcion = { titulo: string; detalle: string }

/** Opciones del informe pago: las del motor de reglas más vías generales que aplican al perfil. Sin inventar montos. */
export function opcionesParaCompletar(plan: Plan): Opcion[] {
  const { p, r } = plan
  const out: Opcion[] = [
    ...r.regimenesEspeciales.map((e) => ({ titulo: 'Régimen especial: ' + e.nombre, detalle: e.requisitos + ' ' + e.nota })),
    ...r.alternativas.map((a) => ({ titulo: a.titulo, detalle: a.detalle })),
  ]
  const faltan = r.faltanAniosAportes ?? 0
  const acts = p.actividades ?? []
  if (faltan > 0)
    out.push({
      titulo: 'Seguir aportando hasta completar los años',
      detalle:
        'Te faltarían unos ' +
        anios(faltan) +
        '. Seguir con aportes en relación de dependencia, como autónomo o en el monotributo es la vía más directa. Solo cuentan los meses efectivamente pagados.',
    })
  if (faltan > 0 && acts.some((a) => a === 'autonomo' || a === 'monotributo'))
    out.push({
      titulo: 'Revisar meses impagos como autónomo o monotributista',
      detalle:
        'Compará tus pagos con la Historia Laboral. Las deudas de aportes se regularizan con ARCA según los planes vigentes: confirmá condiciones antes de pagar.',
    })
  if ((p.cajas?.length ?? 0) > 1 || p.cajas?.some((c) => c !== 'ANSES'))
    out.push({
      titulo: 'Sumar años de distintas cajas (reciprocidad)',
      detalle:
        'Los servicios en ANSES y en cajas provinciales, municipales o profesionales se pueden computar juntos. Tramita la caja donde tengas más años: confirmá el criterio en cada organismo.',
    })
  if (p.edad != null && p.edad >= 70 && r.estado !== 'cumple')
    out.push({
      titulo: 'Jubilación por edad avanzada',
      detalle:
        'Desde los 70 años, con al menos 10 años de servicios con aportes y 5 de ellos en los 8 años anteriores al cese. Confirmalo en ANSES.',
    })
  if (!out.length)
    out.push({
      titulo: 'Régimen general',
      detalle: 'Con los datos declarados no hace falta una alternativa. Confirmá los períodos en tu Historia Laboral antes de pedir turno.',
    })
  return out
}

export type Etapa = { cuando: string; pasos: string[] }

export function pasosDelPlan(plan: Plan): Etapa[] {
  const { r } = plan
  const yaPuede = r.estado === 'cumple'
  const etapas: Etapa[] = [
    {
      cuando: 'Esta semana',
      pasos: [
        'Entrá a Mi ANSES con tu Clave de la Seguridad Social y descargá la Historia Laboral. No compartas esa clave con nadie.',
        'Compará la Historia Laboral mes por mes con tus recibos o comprobantes y anotá los períodos que faltan.',
        ...plan.acciones.filter((a) => !/Historia Laboral|consulta con la caja/.test(a)),
      ],
    },
    {
      cuando: 'En las próximas 2 a 4 semanas',
      pasos: [
        ...(plan.empleado ? ['Pedí las certificaciones de servicios a cada empleador (podés usar el borrador de tu carpeta).'] : []),
        'Reuní la documentación de la sección 5 en una carpeta, en papel o digital.',
        ...(r.faltanAniosAportes ? ['Elegí con qué opción de la sección 3 vas a completar los aportes y confirmá requisitos en ANSES.'] : []),
      ],
    },
  ]
  etapas.push(
    yaPuede
      ? {
          cuando: 'Cuando tengas todo',
          pasos: [
            'Sacá turno en ANSES (web o línea 130). El trámite es gratuito.',
            'Llevá la documentación y las preguntas de la sección 5.',
            'Guardá el comprobante del inicio del trámite y seguí el expediente en Mi ANSES.',
          ],
        }
      : {
          cuando: 'Mientras tanto',
          pasos: [
            r.faltanAniosEdad
              ? 'Faltan ' + anios(r.faltanAniosEdad) + ' para la edad mínima: conviene dejar todo listo uno o dos años antes.'
              : 'Revisá cada seis meses que los nuevos aportes figuren en la Historia Laboral.',
            'Volvé a hacer el chequeo si cambian tus datos: el informe se actualiza solo.',
          ],
        },
  )
  return etapas.map((e) => ({ ...e, pasos: [...new Set(e.pasos)] }))
}
