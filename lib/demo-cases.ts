import type { Perfil } from './profile'

export const casos: Record<string, { titulo: string; perfil: Perfil }> = {
  cuidados: {
    titulo: 'Aportes faltantes y dos hijos',
    perfil: {
      simulado: true,
      rol: 'propio',
      edad: 60,
      sexo: 'mujer',
      aniosAportes: 20,
      hijos: 2,
      actividades: ['relacion_dependencia'],
      cajas: ['ANSES'],
      jurisdicciones: ['Buenos Aires'],
      pendientes: 'si',
    },
  },
  docente: {
    titulo: 'Docencia en dos jurisdicciones',
    perfil: {
      simulado: true,
      rol: 'familiar',
      edad: 58,
      sexo: 'mujer',
      aniosAportes: 26,
      actividades: ['docente'],
      cajas: ['ANSES', 'Provincial'],
      jurisdicciones: ['Buenos Aires', 'Ciudad Autónoma de Buenos Aires'],
    },
  },
  cajas: {
    titulo: 'Caja profesional y empleo en relación de dependencia',
    perfil: {
      simulado: true,
      rol: 'profesional',
      edad: 65,
      sexo: 'varon',
      aniosAportes: 29,
      provincia: 'Ciudad Autónoma de Buenos Aires',
      jurisdicciones: ['Buenos Aires'],
      cajas: ['Profesional', 'ANSES'],
      actividades: ['profesional_contador', 'relacion_dependencia'],
    },
  },
}
export function demoId(id: string | null) {
  return id && Object.hasOwn(casos, id) ? id : ''
}
