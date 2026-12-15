/**
 * Guías por régimen o situación (landings SEO).
 * Todo el contenido sale de las fichas de /knowledge (cada una con fecha de verificación y fuentes oficiales).
 * Regla: sin montos en pesos ni plazos inventados (única excepción: haber-minimo-bono-diciembre-2026, que fija el mes y cita la resolución). Lo que no está confirmado se marca "A verificar".
 */
export type Fuente = { titulo: string; url: string }
/** Un texto con referencias a `fuentes` (índices base 1). */
export type Linea = { t: string; f?: number[] }
export type Seccion = { titulo: string; parrafos?: Linea[]; items?: Linea[] }
export type Guia = {
  slug: string
  /** Ficha(s) de /knowledge de la que sale el contenido. La primera marca la fecha de verificación. */
  docs: string[]
  verificado: string
  /** Valor de ?tema= del formulario (ver app/contratar/perfil). */
  tema: 'aportes' | 'especial' | 'cajas' | 'familiar' | 'profesional'
  nombreCorto: string
  h1: string
  metaTitle: string
  description: string
  keywords: string[]
  bajada: string
  secciones: Seccion[]
  errores: string[]
  faq: { q: string; a: string }[]
  fuentes: Fuente[]
  relacionadas: string[]
}

const L = (t: string, ...f: number[]): Linea => (f.length ? { t, f } : { t })

export const GUIAS: Guia[] = [
  {
    slug: 'docentes',
    docs: ['docentes'],
    verificado: '2026-12-15',
    tema: 'especial',
    nombreCorto: 'Docentes',
    h1: 'Jubilación docente: requisitos del régimen especial (82% móvil)',
    metaTitle: 'Jubilación docente en Argentina: requisitos y 82% móvil',
    description:
      'Edad, años de servicio y años frente a alumnos para jubilarte como docente (Ley 24.016). Qué cambia en universitarios, frontera y provincias con caja propia.',
    keywords: ['jubilación docente', 'Ley 24.016', '82% móvil', 'jubilación docente universitario', 'docente de frontera'],
    bajada:
      'Los docentes tienen un régimen especial con requisitos distintos al general. Acá está lo que dice la ley y qué papeles conviene pedir. Es orientación: el cálculo final lo hace ANSES o tu caja.',
    secciones: [
      {
        titulo: 'A quién alcanza la Ley 24.016',
        items: [
          L('Docentes de nivel inicial, primario, medio, técnico y superior no universitario, de establecimientos públicos o privados, que aportan a ANSES.', 1),
          L('No alcanza a docentes universitarios (tienen la Ley 26.508) ni a docentes de provincias con caja propia, que se jubilan por esa caja (por ejemplo Buenos Aires, Córdoba o Santa Fe).'),
          L('La ley había sido derogada en 1994 y el Decreto 137/2005 restituyó su aplicación, con un aporte personal adicional del 2%.', 2),
        ],
      },
      {
        titulo: 'Requisitos',
        items: [
          L('Edad: 60 años los varones y 57 las mujeres.', 1, 3),
          L('Servicios: 25 años, de los cuales al menos 10 al frente de alumnos (continuos o discontinuos). Si estuviste menos de 10 años al frente de alumnos, se necesitan 30 años de servicios docentes.', 1, 3),
          L('Escuelas de ubicación muy desfavorable o de educación especial: cada 3 años efectivos cuentan como 4.', 1),
          L('Con años docentes y años en otras actividades, se hace un prorrateo de edad y años según cada tipo de servicio. El cálculo exacto lo hace ANSES.', 1),
        ],
      },
      {
        titulo: 'Cuánto se cobra',
        items: [
          L('82% móvil de la remuneración del cargo u horas que tenías al cese, o del cargo de mayor jerarquía que hayas tenido al menos 24 meses.', 1),
          L('ANSES paga la diferencia entre el haber del régimen general y ese 82% como suplemento "Régimen Especial para Docentes".', 2),
          L('El porcentaje no sube aunque tengas más edad o más años.', 1),
        ],
      },
      {
        titulo: 'Docentes de frontera y universitarios',
        items: [
          L('Docentes de frontera (primario o preprimario, o enseñanza diferenciada): sin límite de edad, con 25 años al frente directo de alumnos.', 3),
          L('Docentes de universidades públicas nacionales (Ley 26.508): 25 años de servicios universitarios, 10 al frente de alumnos, 60 años las mujeres y 65 los varones, y que el último cese sea en la docencia universitaria. Haber no menor al 82% del cargo (o suma de cargos) al cese, desempeñados al menos 60 meses, con 2% adicional de aporte.', 4),
        ],
      },
      {
        titulo: 'Papeles que conviene juntar',
        items: [
          L('DNI y tu historia laboral de Mi ANSES.', 3),
          L('Si faltan aportes: certificaciones de servicios de cada escuela; si no hay, recibos, comprobantes de obra social o declaración jurada.', 3),
          L('Pedí que la certificación diga qué años fueron al frente de alumnos, discriminados.', 3),
        ],
      },
    ],
    errores: [
      'No pedir que la certificación diga qué años fueron frente a alumnos.',
      'Tener años en una provincia con caja propia y otros en CABA o en escuelas privadas sin averiguar qué caja es la que otorga la jubilación.',
      'Renunciar antes de tener los requisitos: el 82% exige cesar en el cargo, pero con los requisitos ya cumplidos.',
    ],
    faq: [
      { q: '¿Cuántos años necesito para jubilarme como docente?', a: 'En el régimen de la Ley 24.016 son 25 años de servicios, con al menos 10 al frente de alumnos; si hubo menos de 10 al frente de alumnos, 30 años de servicios docentes. La edad es 60 los varones y 57 las mujeres.' },
      { q: '¿Qué porcentaje cobra un docente?', a: 'El 82% móvil de la remuneración del cargo u horas al cese, o del cargo de mayor jerarquía ejercido al menos 24 meses.' },
      { q: 'Soy docente en una provincia con caja propia, ¿me sirve esto?', a: 'No necesariamente. Los docentes de provincias con caja propia se jubilan por esa caja, que tiene sus propios requisitos. Consultá con tu caja.' },
    ],
    fuentes: [
      { titulo: 'Ley 24.016 (régimen jubilatorio docente)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24016-415/texto' },
      { titulo: 'Decreto 137/2005', url: 'https://www.argentina.gob.ar/normativa/nacional/decreto-137-2005-103976/texto' },
      { titulo: 'ANSES: jubilación docente y docente de frontera', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/actividades-especiales/jubilacion-docente-y-docente-de-frontera' },
      { titulo: 'Ley 26.508 (docentes universitarios), InfoLEG', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/155000-159999/157398/norma.htm' },
    ],
    relacionadas: ['regimen-general', 'moratoria-plan-de-pagos'],
  },
  {
    slug: 'autonomos-monotributistas',
    docs: ['autonomos-y-monotributistas'],
    verificado: '2026-12-15',
    tema: 'aportes',
    nombreCorto: 'Autónomos y monotributistas',
    h1: 'Jubilación de autónomos y monotributistas: qué cuenta y qué no',
    metaTitle: 'Jubilación de monotributistas y autónomos en Argentina',
    description:
      'Requisitos, qué meses suman, cuánto pesa cada aporte en el haber y cómo regularizar. Para monotributistas, autónomos y monotributo social.',
    keywords: ['jubilación monotributista', 'jubilación autónomos', 'aportes monotributo', 'monotributo social jubilación', 'SICAM'],
    bajada:
      'Si trabajás por tu cuenta, lo que importa es que los meses estén pagos y en qué categoría aportaste. Esta guía resume qué dicen ANSES y ARCA. Es orientación, no un cálculo oficial.',
    secciones: [
      {
        titulo: 'Requisitos para jubilarte',
        items: [
          L('Los mismos que el régimen general: 60 años las mujeres, 65 los varones y 30 años de aportes.', 1),
          L('Se aplica la misma compensación: 2 años de edad de más por cada año de aportes que falte.', 1),
        ],
      },
      {
        titulo: 'Autónomos',
        items: [
          L('El aporte personal de los autónomos es del 27% sobre la renta de referencia de su categoría.', 2),
          L('ARCA publica la tabla de categorías y montos, que cambia; consultala siempre en la fuente.', 3),
          L('Para el haber, la PC y la PAP se calculan sobre el promedio de las categorías en que aportaste: más categoría, más haber.', 2),
        ],
      },
      {
        titulo: 'Monotributistas',
        items: [
          L('La cuota tiene tres partes: impuesto integrado, aporte al SIPA y obra social.', 4),
          L('Cada mes pagado cuenta como un mes de aportes. Como el componente previsional es bajo, en general el haber queda cerca del mínimo; para cobrar más hace falta aportar más, por ejemplo como autónomo en una categoría alta. Esto es orientación, no un cálculo oficial.', 1, 4),
          L('No pagan el componente SIPA, entre otros, quienes ya aportan a otro régimen previsional obligatorio (por ejemplo una caja profesional) y los menores de 18.', 4),
        ],
      },
      {
        titulo: 'Monotributo social',
        items: [
          L('Pensado para personas en situación de vulnerabilidad social: se paga solo el 50% de la obra social, y el componente impositivo y el previsional están exentos. Aun así da acceso a la cobertura previsional.', 5),
          L('Es compatible con la AUH y con jubilaciones o pensiones que no superen el haber mínimo.', 5),
        ],
      },
      {
        titulo: 'Qué hacer ahora',
        items: [
          L('Entrá a SICAM en ARCA con tu clave fiscal y bajá tu historia de pagos. Verificá que no haya meses impagos.', 1),
          L('Si te faltan meses de autónomo, ANSES informa que podés regularizarlos con un plan de facilidades de ARCA al iniciar el trámite. A verificar: condiciones y costo actuales del plan.', 1),
          L('Si sos profesional con caja propia, revisá cómo se combinan las cajas antes de decidir.'),
        ],
      },
    ],
    errores: [
      'Creer que un mes de monotributo adeudado cuenta igual: los meses impagos no suman.',
      'Mezclar meses en que aportaste en relación de dependencia y como monotributista: los meses simultáneos no se suman dos veces para llegar a los 30 años.',
      'Darse de baja del monotributo sin pasarse a otro régimen y quedar años sin aportes.',
    ],
    faq: [
      { q: '¿Los monotributistas se pueden jubilar?', a: 'Sí. Los requisitos son los del régimen general: 60 años las mujeres, 65 los varones y 30 años de aportes, y cada mes pagado del monotributo cuenta como mes de aportes.' },
      { q: '¿Los meses con deuda en el monotributo cuentan?', a: 'No. Los meses impagos no suman. ANSES informa que algunos períodos de autónomos se pueden regularizar con un plan de facilidades de ARCA; las condiciones actuales hay que verificarlas.' },
      { q: '¿Cuánto voy a cobrar siendo monotributista?', a: 'Depende de lo que aportaste. El aporte previsional del monotributo es bajo, así que en general el haber queda cerca del mínimo. Es una orientación general, no un cálculo oficial.' },
    ],
    fuentes: [
      { titulo: 'ANSES: monotributistas y autónomos', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/monotributistas-y-autonomos' },
      { titulo: 'Ley 24.241 (texto actualizado), InfoLEG', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
      { titulo: 'ARCA: categorías y aportes de autónomos 2026', url: 'https://www.arca.gob.ar/autonomos/categorias-y-aportes/2026.asp' },
      { titulo: 'ARCA: categorías del monotributo', url: 'https://arca.gob.ar/monotributo/categorias.asp' },
      { titulo: 'ARCA: monotributo social', url: 'https://arca.gob.ar/monotributo/monotributo-social/que-es-y-quienes-pueden-acceder/' },
    ],
    relacionadas: ['regimen-general', 'moratoria-plan-de-pagos'],
  },
  {
    slug: 'moratoria-plan-de-pagos',
    docs: ['moratoria-ley-24476', 'sipa-requisitos-y-calculo'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'Moratoria y plan de pagos',
    h1: 'Moratoria previsional (Ley 24.476): qué años se pueden pagar y qué pasó con la 27.705',
    metaTitle: 'Moratoria previsional 24.476: quién puede y qué períodos',
    description:
      'La única moratoria que informa ANSES a diciembre de 2026: qué períodos se pueden incluir, cómo se paga en cuotas y por qué no hace falta un gestor para anotarse.',
    keywords: ['moratoria previsional', 'Ley 24.476', 'moratoria jubilatoria 2026', 'Ley 27.705', 'comprar años de aportes'],
    bajada:
      'Si ya tenés la edad pero te faltan años de aportes, la moratoria permite pagarlos. Hay reglas estrictas sobre qué períodos entran. Esto es lo que informa ANSES; los parámetros exactos los define ANSES al evaluar tu caso.',
    secciones: [
      {
        titulo: 'Qué es y quién puede usarla',
        items: [
          L('Es un plan para pagar aportes de años que no se hicieron, para llegar a los 30 años exigidos. Se hace en ANSES al iniciar la jubilación.', 1),
          L('Es para personas que ya tienen la edad para jubilarse (o para una pensión por fallecimiento de un trabajador) pero no los años de aportes.', 1),
          L('Está sujeta a una evaluación socioeconómica previa de ANSES. Los parámetros se actualizan por resolución. A verificar el valor vigente.', 1, 2),
        ],
      },
      {
        titulo: 'Qué períodos se pueden incluir',
        items: [
          L('Solo períodos entre el 1/1/1955 y el 30/9/1993, y desde los 18 años de edad.', 1, 3),
          L('Consecuencia práctica: sirve sobre todo a personas nacidas antes de 1975. Ejemplo simulado: si naciste en 1966, podés incluir desde 1984 hasta 9/1993, como máximo unos 9 años y 9 meses.', 1),
          L('No se pueden "comprar" años posteriores a septiembre de 1993.', 1),
        ],
      },
      {
        titulo: 'Cómo se paga',
        items: [
          L('De contado o en hasta 60 cuotas, que se ajustan cada semestre por movilidad.', 1),
          L('Las cuotas se descuentan del haber. A verificar: el monto exacto por período; ANSES lo calcula en el momento.', 1),
        ],
      },
      {
        titulo: 'La moratoria de la Ley 27.705 está cerrada',
        items: [
          L('La Unidad de Pago de la Ley 27.705 terminó el 23/03/2025 y no figura ninguna prórroga en las normas que la modifican.', 4, 5),
          L('A verificar: si la "Unidad de Cancelación" para personas en actividad (Cap. III de la Ley 27.705) sigue abierta.', 5),
        ],
      },
      {
        titulo: 'Se puede combinar con otras vías',
        items: [
          L('Se puede combinar con el reconocimiento de aportes por tareas de cuidado (mujeres con hijos).', 6),
          L('La compensación de edad (2 años de edad por 1 año de aportes) también ayuda a llegar a los 30 años.', 7),
        ],
      },
    ],
    errores: [
      'Pensar que se pueden comprar años de 1995 o de 2010: no, solo hasta septiembre de 1993.',
      'Pagar a un gestor para "anotarse en la moratoria": la moratoria se tramita gratis en ANSES.',
      'No pasar la evaluación socioeconómica por tener bienes o ingresos altos: en ese caso hay que mirar otras vías.',
    ],
    faq: [
      { q: '¿Sigue abierta la moratoria previsional?', a: 'Al 12/12/2026 ANSES informa solo la moratoria de la Ley 24.476. La de la Ley 27.705 terminó el 23/03/2025 y no figura ninguna prórroga.' },
      { q: '¿Qué años puedo incluir en la moratoria?', a: 'Solo períodos entre el 1/1/1955 y el 30/9/1993, desde los 18 años de edad. Por eso sirve sobre todo a personas nacidas antes de 1975.' },
      { q: '¿Necesito un gestor para anotarme?', a: 'No. Se tramita gratis en ANSES al iniciar la jubilación. Un profesional puede ayudar en casos complejos, pero no es obligatorio.' },
    ],
    fuentes: [
      { titulo: 'ANSES: moratorias previsionales', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales' },
      { titulo: 'Resolución ANSES 152/2025', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-152-2025-410302/texto' },
      { titulo: 'Ley 24.476 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24476-30341/actualizacion' },
      { titulo: 'Resolución ANSES 76/2023', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto' },
      { titulo: 'Ley 27.705', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-27705-380615/texto' },
      { titulo: 'argentina.gob.ar: reconocimiento de aportes por tareas de cuidado', url: 'https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado' },
      { titulo: 'Ley 24.241 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion' },
    ],
    relacionadas: ['mujeres-con-hijos', 'regimen-general'],
  },
  {
    slug: 'mujeres-con-hijos',
    docs: ['tareas-de-cuidado'],
    verificado: '2026-12-15',
    tema: 'aportes',
    nombreCorto: 'Mujeres con hijos',
    h1: 'Años de aportes por tareas de cuidado: cuántos te reconocen por cada hijo',
    metaTitle: 'Aportes por hijos (tareas de cuidado): cuántos años suman',
    description:
      'Si tenés 60 años o más y te faltan aportes, el reconocimiento por tareas de cuidado suma años por cada hijo. Cuántos, requisitos y qué papeles llevar.',
    keywords: ['tareas de cuidado jubilación', 'aportes por hijos', 'jubilación mujeres con hijos', 'Decreto 475/2021', 'reconocimiento de aportes'],
    bajada:
      'Es un reconocimiento de años de aportes para mujeres con hijos que ya tienen la edad pero no llegan a los 30 años. Pedilo antes de iniciar la jubilación: después ya no se puede.',
    secciones: [
      {
        titulo: 'Qué es',
        items: [
          L('Un reconocimiento de años de aportes para mujeres con hijos que tienen 60 años o más y no completan los 30 años de aportes.', 1),
          L('Está en el art. 22 bis de la Ley 24.241, incorporado por el Decreto 475/2021.', 2),
        ],
      },
      {
        titulo: 'Cuánto se reconoce',
        items: [
          L('1 año por cada hijo.', 1),
          L('2 años por cada hijo adoptado.', 1),
          L('1 año adicional por cada hijo con discapacidad.', 1),
          L('2 años adicionales por hijo si cobraste la AUH al menos 12 meses.', 1),
          L('Además, se reconocen los plazos de licencia y excedencia por maternidad que hayas usado.', 1),
        ],
      },
      {
        titulo: 'Requisitos y papeles',
        items: [
          L('Ser mujer de 60 años o más, sin jubilación otorgada ni en trámite.', 1),
          L('Documentación: DNI, partidas de nacimiento, CUD si hay un hijo con discapacidad y sentencia de adopción si corresponde.', 1),
          L('Revisá en Mi ANSES que los hijos estén cargados en "Datos personales y familiares".', 1),
        ],
      },
      {
        titulo: 'Se combina con la moratoria',
        items: [
          L('Es compatible con la moratoria de la Ley 24.476 y se puede complementar con ella.', 1),
          L('Ejemplo simulado: una mujer de 60 años con 22 años de aportes y 3 hijos, uno con discapacidad, suma 3 + 1 = 4 años y llega a 26. Le faltan 4: puede evaluar la moratoria (si tiene períodos entre 1955 y 9/1993 desde los 18 años y pasa la evaluación) o esperar y compensar edad.', 1),
        ],
      },
    ],
    errores: [
      'Creer que también aplica a varones: la página oficial lo dirige a mujeres.',
      'Iniciar la jubilación sin pedirlo: una vez otorgada la jubilación, ya no se puede pedir.',
    ],
    faq: [
      { q: '¿Cuántos años de aportes me reconocen por cada hijo?', a: '1 año por hijo, 2 por hijo adoptado, más 1 por hijo con discapacidad y 2 si cobraste la AUH al menos 12 meses por ese hijo. También se reconocen las licencias por maternidad usadas.' },
      { q: '¿Desde qué edad se puede pedir?', a: 'Desde los 60 años, sin jubilación otorgada ni en trámite.' },
      { q: '¿Se puede pedir después de jubilarme?', a: 'No. Es requisito no tener jubilación otorgada ni en trámite, así que hay que pedirlo antes.' },
    ],
    fuentes: [
      { titulo: 'argentina.gob.ar: reconocimiento de aportes por tareas de cuidado', url: 'https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado' },
      { titulo: 'Ley 24.241 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion' },
    ],
    relacionadas: ['moratoria-plan-de-pagos', 'regimen-general'],
  },
  {
    slug: 'regimen-general',
    docs: ['sipa-requisitos-y-calculo', 'tramite-jubilacion-anses'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'Régimen general',
    h1: '¿Ya me puedo jubilar? Requisitos del régimen general (SIPA) y cómo se calcula',
    metaTitle: '¿Ya me puedo jubilar? Requisitos del régimen general',
    description:
      'Edad, 30 años de aportes, compensación por edad y cómo se arma el haber (PBU, PC y PAP). Más los pasos para iniciar el trámite en ANSES, que es gratuito.',
    keywords: ['cuándo me puedo jubilar', 'requisitos jubilación ANSES', '30 años de aportes', 'PBU PC PAP', 'cómo iniciar la jubilación'],
    bajada:
      'El régimen general de la Ley 24.241 alcanza a quienes trabajan en relación de dependencia, a autónomos y a monotributistas. Estos son los requisitos, cómo se arma el haber y los pasos del trámite.',
    secciones: [
      {
        titulo: 'Requisitos',
        items: [
          L('Edad: 60 años las mujeres y 65 los varones.', 1, 2),
          L('Aportes: 30 años de servicios con aportes, en uno o más regímenes del sistema de reciprocidad.', 2),
          L('Las mujeres pueden seguir trabajando hasta los 65 si quieren.', 2),
          L('Los regímenes especiales (docentes, tareas insalubres, rurales y otros) tienen requisitos distintos.'),
        ],
      },
      {
        titulo: 'Compensación de edad por años de aportes',
        items: [
          L('Si tenés más edad que la exigida, cada 2 años de edad de más compensan 1 año de aportes que falta.', 2),
          L('Ejemplo simulado: una mujer de 62 años se puede jubilar con 29 años de aportes. Un varón de 69 compensa 2 años y necesita 28.', 3),
          L('Solo sirve para llegar al mínimo de años. No aumenta el haber.', 2),
        ],
      },
      {
        titulo: 'Cómo se calcula el haber',
        parrafos: [L('El haber de la jubilación ordinaria es la suma de tres partes:', 2)],
        items: [
          L('PBU (Prestación Básica Universal): un monto fijo, igual para todos los que se jubilan por este régimen. Se actualiza todos los meses por resolución de ANSES.', 2),
          L('PC (Prestación Compensatoria): reconoce los años aportados antes de julio de 1994. En relación de dependencia es el 1,5% por cada año de servicios con aportes, hasta 35 años, sobre el promedio de las remuneraciones actualizadas de los últimos 10 años.', 2),
          L('PAP (Prestación Adicional por Permanencia): reconoce los años aportados desde julio de 1994, también a razón de 1,5% por año.', 2),
          L('Hay un haber mínimo y un máximo, que también cambian cada mes. Consultá el valor del mes en ANSES.'),
        ],
      },
      {
        titulo: 'Cómo iniciar el trámite (es gratuito)',
        items: [
          L('Creá tu Clave de la Seguridad Social en Mi ANSES.', 4),
          L('Revisá tu historia laboral (Trabajo > Consultar Historia Laboral). Es solo informativa; para certificarla hay que pedir un Reconocimiento de Servicios.', 5),
          L('Si faltan aportes, conseguí pruebas: certificaciones de servicios, recibos de sueldo, comprobantes de obra social o una declaración jurada.', 6),
          L('Sacá turno en ANSES y llevá DNI, el formulario PS 6.18 y la documentación de los aportes faltantes.', 7),
          L('Si te faltan años: mirá la compensación por edad, las tareas de cuidado (mujeres con hijos) y la moratoria 24.476.'),
        ],
      },
    ],
    errores: [
      'Creer que con 30 años "de trabajo" alcanza: tienen que ser años con aportes registrados.',
      'Confiar en que "el empleador aportó" sin verificarlo en Mi ANSES.',
      'Dar tu clave de la Seguridad Social a desconocidos o pagar a "gestores" no registrados para un trámite que es gratuito.',
      'Esperar a cumplir la edad para recién mirar la historia laboral.',
    ],
    faq: [
      { q: '¿Cuántos años de aportes necesito para jubilarme?', a: '30 años de servicios con aportes, además de la edad: 60 las mujeres y 65 los varones. Si tenés más edad que la exigida, cada 2 años de más compensan 1 año de aportes que falte.' },
      { q: '¿Cómo se calcula la jubilación?', a: 'Con la suma de la PBU (monto fijo), la PC (años aportados antes de julio de 1994) y la PAP (años desde julio de 1994), con un mínimo y un máximo que se actualizan cada mes.' },
      { q: '¿Tengo que pagarle a alguien para jubilarme?', a: 'No. El trámite en ANSES es gratuito. Un abogado previsionalista puede convenir en casos complejos, pero no es obligatorio.' },
    ],
    fuentes: [
      { titulo: 'ANSES: cómo iniciar mi jubilación', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion' },
      { titulo: 'Ley 24.241 (texto actualizado), InfoLEG', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
      { titulo: 'argentina.gob.ar: jubilación como trabajador en relación de dependencia', url: 'https://www.argentina.gob.ar/servicio/tramitar-la-jubilacion-como-trabajador-en-relacion-de-dependencia' },
      { titulo: 'Mi ANSES', url: 'https://www.anses.gob.ar/mi-anses' },
      { titulo: 'argentina.gob.ar: consultar tu historia laboral', url: 'https://www.argentina.gob.ar/servicio/consultar-tu-historia-laboral' },
      { titulo: 'argentina.gob.ar: certificación de servicios', url: 'https://www.argentina.gob.ar/servicio/obtener-la-certificacion-de-servicios' },
      { titulo: 'argentina.gob.ar: solicitar turnos en ANSES', url: 'https://www.argentina.gob.ar/servicio/solicitar-turnos-en-anses' },
    ],
    relacionadas: ['autonomos-monotributistas', 'moratoria-plan-de-pagos', 'mujeres-con-hijos', 'como-iniciar-jubilacion-anses-turno-documentos'],
  },
  {
    slug: 'servicio-domestico',
    docs: ['casas-particulares'],
    verificado: '2026-12-15',
    tema: 'aportes',
    nombreCorto: 'Servicio doméstico',
    h1: 'Jubilación de trabajadoras y trabajadores de casas particulares',
    metaTitle: 'Jubilación del servicio doméstico (casas particulares)',
    description:
      'Requisitos y qué hacer si tu empleador aportó de menos: cuándo un mes cuenta completo, cómo completar la diferencia en ARCA y qué papeles juntar.',
    keywords: ['jubilación servicio doméstico', 'casas particulares jubilación', 'aportes empleada doméstica', 'ARCA casas particulares', 'jubilación trabajadora doméstica'],
    bajada:
      'Si trabajás o trabajaste en casas particulares, lo que define tu jubilación es que los aportes estén registrados y completos. Esta guía resume lo que informan ARCA y argentina.gob.ar. Según nuestra ficha, la confianza de esta información es media: confirmá tu caso con ANSES.',
    secciones: [
      {
        titulo: 'Requisitos',
        items: [
          L('60 años las mujeres y 65 los varones, con 30 años de servicios. Son los mismos que el régimen general; ANSES lo trata como actividad especial por la forma de aportar.', 1),
          L('Se aplican las mismas herramientas para completar años: compensación por edad, tareas de cuidado y moratoria 24.476.'),
        ],
      },
      {
        titulo: 'Cuándo un mes cuenta completo',
        items: [
          L('Según ARCA, para tener derecho a la jubilación las contribuciones tienen que ser iguales o mayores a la cuota de la categoría de 16 horas semanales o más.', 2),
          L('Si la persona empleadora pagó menos (por ejemplo, por trabajar menos horas), la trabajadora puede pagar la diferencia desde el portal de Casas Particulares de ARCA.', 2),
          L('Si no se completa, ese mes puede no computarse entero. A verificar en cada caso con ANSES.', 2),
        ],
      },
      {
        titulo: 'Qué hacer',
        items: [
          L('Revisá en Mi ANSES que figuren los aportes de cada empleador.'),
          L('Si trabajaste menos de 16 horas semanales, mirá en ARCA si conviene pagar la diferencia.', 2),
          L('Juntá recibos y la constancia de registración de cada casa.'),
        ],
      },
    ],
    errores: [
      'Creer que con estar registrada alcanza aunque se trabaje pocas horas: puede faltar completar el aporte.',
      'No reclamar el registro: los años en negro no cuentan salvo que se prueben.',
    ],
    faq: [
      { q: '¿Cuántos años de aportes necesita una trabajadora de casas particulares?', a: '30 años de servicios, con 60 años de edad las mujeres y 65 los varones, según argentina.gob.ar.' },
      { q: '¿Qué pasa si mi empleador aportó por menos horas?', a: 'Según ARCA, las contribuciones tienen que igualar la cuota de la categoría de 16 horas semanales o más. Si se pagó menos, la trabajadora puede pagar la diferencia desde el portal de Casas Particulares; si no, ese mes puede no computarse entero.' },
    ],
    fuentes: [
      { titulo: 'argentina.gob.ar: jubilación por actividades especiales', url: 'https://www.argentina.gob.ar/servicio/obtener-una-jubilacion-por-actividades-especiales' },
      { titulo: 'ARCA: jubilación en Casas Particulares', url: 'https://www.arca.gob.ar/casasparticulares/ayuda/empleador/jubilacion.asp' },
    ],
    relacionadas: ['regimen-general', 'moratoria-plan-de-pagos', 'mujeres-con-hijos'],
  },
  {
    slug: 'moratoria-24-476-por-edad',
    docs: ['moratoria-ley-24476'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'Moratoria por edad',
    h1: 'Moratoria 24.476: cuántos años podés incluir según tu edad y año de nacimiento',
    metaTitle: 'Moratoria 24.476: años que cubre según tu edad',
    description:
      'Solo períodos entre 1955 y septiembre de 1993, desde los 18 años. Ejemplos por año de nacimiento y cómo combinarla con tareas de cuidado. Orientación, no cálculo ANSES.',
    keywords: ['moratoria 24.476 años', 'cuántos años moratoria', 'moratoria por edad', 'comprar aportes 1993', 'moratoria nacimiento 1966'],
    bajada:
      'La moratoria no cubre cualquier hueco: el tope histórico es septiembre de 1993 y solo cuenta desde que cumplís 18. Esta guía traduce eso a ejemplos por edad; ANSES define el monto y la evaluación en el trámite.',
    secciones: [
      {
        titulo: 'Regla fija de fechas',
        items: [
          L('Solo períodos entre el 1/1/1955 y el 30/9/1993, y desde los 18 años de edad.', 1, 3),
          L('No se pueden incluir años posteriores a septiembre de 1993.', 1),
          L('Quien ya tiene la edad para jubilarse (o para pensión por fallecimiento de un trabajador) pero no los 30 años de aportes, y pasa la evaluación socioeconómica de ANSES.', 1),
        ],
      },
      {
        titulo: 'Cuántos años caben según cuándo naciste',
        items: [
          L('Sirve sobre todo a personas nacidas antes de 1975: el último mes comprable es 9/1993.', 1),
          L('Ejemplo simulado: nacida en 1966 → desde 1984 hasta 9/1993, como máximo unos 9 años y 9 meses.', 1),
          L('Ejemplo simulado: nacida en 1975 → desde 1993 solo un tramo muy corto hasta 9/1993; quien nació después de 1975 en la práctica no tiene ventana en la moratoria 24.476.', 1),
        ],
      },
      {
        titulo: 'Cómo se paga y qué más suma',
        items: [
          L('De contado o en hasta 60 cuotas ajustadas por movilidad; las cuotas se descuentan del haber. A verificar el monto por período en el trámite.', 1),
          L('Se puede combinar con el reconocimiento de aportes por tareas de cuidado (mujeres con hijos).', 6),
        ],
      },
    ],
    errores: [
      'Esperar comprar años de los 2000 o 2010: el corte es septiembre de 1993.',
      'Pedir la moratoria sin tener ya la edad de jubilación.',
      'Asumir que entra sin la evaluación socioeconómica de ANSES.',
    ],
    faq: [
      { q: '¿Cuántos años de moratoria puedo tener si nací en 1966?', a: 'Como máximo los meses entre cumplir 18 (1984) y 30/9/1993: unos 9 años y 9 meses, si calificás y pasás la evaluación. Es un ejemplo orientativo; ANSES confirma en el trámite.' },
      { q: '¿La moratoria reemplaza los aportes por hijos?', a: 'No. Son vías distintas y se pueden complementar: primero tareas de cuidado y después moratoria para los años que falten.' },
    ],
    fuentes: [
      { titulo: 'ANSES: moratorias previsionales', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/moratorias-previsionales' },
      { titulo: 'Resolución ANSES 152/2025', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-152-2025-410302/texto' },
      { titulo: 'Ley 24.476 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24476-30341/actualizacion' },
      { titulo: 'Resolución ANSES 76/2023', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-76-2023-381881/texto' },
      { titulo: 'Ley 27.705', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-27705-380615/texto' },
      { titulo: 'argentina.gob.ar: reconocimiento de aportes por tareas de cuidado', url: 'https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado' },
    ],
    relacionadas: ['moratoria-plan-de-pagos', 'mujeres-con-hijos', 'regimen-general'],
  },
  {
    slug: 'tareas-cuidado-adopcion-discapacidad',
    docs: ['tareas-de-cuidado'],
    verificado: '2026-12-15',
    tema: 'aportes',
    nombreCorto: 'Hijos adoptados y discapacidad',
    h1: 'Tareas de cuidado: años por hijo adoptado, con discapacidad y con AUH',
    metaTitle: 'Aportes por hijo adoptado y discapacidad (cuidado)',
    description:
      'Cuántos años suma cada caso (hijo, adopción, discapacidad, AUH 12 meses) y qué papeles pedir antes de iniciar la jubilación. Solo mujeres de 60 o más.',
    keywords: ['tareas de cuidado adopción', 'aportes hijo discapacidad', 'AUH años jubilación', 'Decreto 475/2021', 'reconocimiento aportes hijos'],
    bajada:
      'El reconocimiento por tareas de cuidado suma años distintos según cada hijo. Pedilo antes de otorgar la jubilación: después ANSES no lo abre. No es un trámite automático ni una garantía de los 30 años.',
    secciones: [
      {
        titulo: 'Tabla de años por hijo',
        items: [
          L('1 año por cada hijo.', 1),
          L('2 años por cada hijo adoptado.', 1),
          L('1 año adicional por cada hijo con discapacidad.', 1),
          L('2 años adicionales por hijo si cobraste la AUH al menos 12 meses.', 1),
          L('También se reconocen las licencias y excedencias por maternidad que hayas usado.', 1),
        ],
      },
      {
        titulo: 'Ejemplo simulado (un hijo con discapacidad y AUH)',
        items: [
          L('Madre con un hijo con discapacidad por el que cobró la AUH 12 meses o más: 1 (hijo) + 1 (discapacidad) + 2 (AUH) = 4 años, si es mujer de 60 o más sin jubilación otorgada ni en trámite.', 1),
        ],
      },
      {
        titulo: 'Papeles y compatibilidad',
        items: [
          L('DNI, partidas de nacimiento, CUD si hay discapacidad y sentencia de adopción si corresponde.', 1),
          L('Revisá en Mi ANSES que los hijos figuren en Datos personales y familiares.', 1),
          L('Es compatible y complementaria con la moratoria de la Ley 24.476.', 1),
        ],
      },
    ],
    errores: [
      'Iniciar la jubilación sin tramitar el reconocimiento: con jubilación otorgada ya no se puede pedir.',
      'Suponer que aplica a varones: la página oficial está dirigida a mujeres.',
      'No llevar CUD o sentencia de adopción y perder años que sí correspondían.',
    ],
    faq: [
      { q: '¿Cuántos años da un hijo adoptado con discapacidad?', a: '2 años por adopción, más 1 adicional por discapacidad, y hasta 2 más si cobraste la AUH al menos 12 meses por ese hijo. Los plazos no se duplican mágicamente: cada regla suma lo que dice la norma.' },
      { q: '¿Se suma con la moratoria?', a: 'Sí. Primero pedís tareas de cuidado y, si aún faltan años, evaluás la moratoria 24.476 con sus límites de fecha.' },
    ],
    fuentes: [
      { titulo: 'Ley 24.241 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion' },
      { titulo: 'argentina.gob.ar: reconocimiento de aportes por tareas de cuidado', url: 'https://www.argentina.gob.ar/servicio/tramitar-el-reconocimiento-de-aportes-por-tareas-de-cuidado' },
    ],
    relacionadas: ['mujeres-con-hijos', 'moratoria-24-476-por-edad', 'moratoria-plan-de-pagos'],
  },
  {
    slug: 'docentes-cordoba-57',
    docs: ['caja-cordoba'],
    verificado: '2026-12-15',
    tema: 'cajas',
    nombreCorto: 'Docentes Córdoba',
    h1: 'Jubilación docente en Córdoba: 57 años las mujeres (Ley 8024)',
    metaTitle: 'Jubilación docente Córdoba: edad 57 y 25 años',
    description:
      'Requisitos de la Caja de Jubilaciones de Córdoba para docentes provinciales: edad, años al frente de alumnos, prorrateo con ANSES y trámite en la Caja.',
    keywords: ['jubilación docente Córdoba', 'caja jubilaciones Córdoba', 'Ley 8024 docente', '57 años docente mujer', 'prorrateo docente Córdoba'],
    bajada:
      'Las docentes mujeres de la provincia se jubilan a los 57 si cumplen los años de servicio en la Caja de Córdoba, no a los 60 del régimen general. Si también aportaste a ANSES, la edad se prorratea.',
    secciones: [
      {
        titulo: 'Requisitos docentes (Ley 8024, art. 19)',
        items: [
          L('60 años los varones y 57 las mujeres.', 1),
          L('25 años de servicios, al menos 10 al frente de alumnos.', 1),
          L('Con menos de 10 años al frente de alumnos se piden 30 años de servicios docentes.', 1),
          L('Personal docente provincial y de institutos privados adscriptos que aportan a la Caja.', 1),
        ],
      },
      {
        titulo: 'Si también tenés años en ANSES u otra caja',
        items: [
          L('La edad se aumenta o disminuye en proporción al tiempo en cada régimen (art. 20).', 1),
          L('Ejemplo simulado: docente mujer con 20 años docentes en la Caja (10+ al frente) y 10 en comercio por ANSES: la edad queda cerca de 58, no 60 ni 57 a secas. La Caja hace el cálculo.', 1),
          L('Los años de otras cajas se suman por reciprocidad; pedí reconocimiento de servicios en ANSES y presentalo en la Caja.', 1),
        ],
      },
      {
        titulo: 'Haber y trámite',
        items: [
          L('82% del promedio actualizado de las últimas 120 remuneraciones con aportes a la Caja, menos el aporte personal (art. 46).', 1),
          L('El trámite se inicia en la Caja de Jubilaciones de Córdoba.', 2),
        ],
      },
    ],
    errores: [
      'Aplicar la edad general de 60 a una docente cordobesa: la mujer docente es 57.',
      'Iniciar solo en ANSES sin mirar si la Caja provincial es la otorgante.',
      'No certificar qué años fueron al frente de alumnos.',
    ],
    faq: [
      { q: '¿A qué edad se jubila una docente mujer en Córdoba?', a: '57 años con 25 años de servicios y al menos 10 al frente de alumnos, según la Ley 8024. Si hubo menos de 10 al frente, se piden 30 años docentes.' },
      { q: '¿Y si trabajé también en el privado por ANSES?', a: 'Se prorratea la edad y los años se suman por reciprocidad. Tramitás en la Caja con las certificaciones de ANSES.' },
    ],
    fuentes: [
      { titulo: 'Ley 8024 Córdoba (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/provincial/ley-8024-123456789-0abc-defg-420-8002ovorpyel/actualizacion' },
      { titulo: 'Caja de Jubilaciones de Córdoba: jubilación ordinaria', url: 'https://cajajubilaciones.cba.gov.ar/tramite/jubilacion-ordinaria/' },
    ],
    relacionadas: ['docentes', 'reciprocidad-caja-otorgante', 'regimen-general'],
  },
  {
    slug: 'reciprocidad-caja-otorgante',
    docs: ['reciprocidad-y-computo-de-servicios'],
    verificado: '2026-12-15',
    tema: 'cajas',
    nombreCorto: 'Reciprocidad',
    h1: 'Reciprocidad: qué caja te jubila cuando aportaste a ANSES y a una provincia',
    metaTitle: 'Reciprocidad jubilatoria: qué caja otorga',
    description:
      'Cómo elegir la caja otorgante (10 años de aportes), prorrateo de edad, haber proporcional y qué pasa con años de monotributo o relación de dependencia.',
    keywords: ['reciprocidad jubilación', 'caja otorgante ANSES', 'sumar años cajas', 'Decreto 9316 reciprocidad', 'jubilación provincia y nación'],
    bajada:
      'Si mezclaste ANSES, una caja provincial o una profesional, los años se pueden sumar, pero una sola caja otorga el beneficio. Elegir mal el inicio del trámite puede demorar meses.',
    secciones: [
      {
        titulo: 'Qué es la reciprocidad',
        items: [
          L('Podés sumar años de distintas cajas adheridas para llegar a los requisitos.', 1),
          L('Una sola caja otorgante paga la jubilación; las demás le pagan su parte proporcional.', 1),
        ],
      },
      {
        titulo: 'Quién es la caja otorgante',
        items: [
          L('Podés elegir entre cajas donde tengas al menos 10 años con aportes; si ninguna llega a 10, la de mayor tiempo.', 1),
          L('La regla práctica de argentina.gob.ar: tramitar en la caja donde tenés más años de aportes.', 2),
          L('Los años en relación de dependencia privada, autónomo o monotributo van al SIPA (ANSES); en reciprocidad son años en ANSES.', 3),
        ],
      },
      {
        titulo: 'Edad y haber',
        items: [
          L('La edad se calcula en proporción a los años en cada caja.', 1),
          L('Ejemplo simulado: 15 años en caja que pide 60 y 15 en otra que pide 65 → edad proporcional 62,5 años.', 1),
          L('Cada caja paga en proporción al tiempo trabajado en ella.', 1),
        ],
      },
      {
        titulo: 'Pasos',
        items: [
          L('Pedir certificación de servicios en cada caja donde aportaste.', 1),
          L('Elegir la otorgante e iniciar el trámite allí con todas las certificaciones.', 1),
        ],
      },
    ],
    errores: [
      'Iniciar en ANSES cuando la provincia tiene más años (o al revés) sin comparar haber y edad prorrateada.',
      'Creer que existe una "caja privada" aparte de ANSES para empleados en blanco.',
      'Olvidar que alguna caja profesional puede no estar adherida: A verificar con cada caja.',
    ],
    faq: [
      { q: '¿Dónde tramito si tengo años en Santa Fe y en ANSES?', a: 'Donde tengas al menos 10 años podés elegir otorgante; si ambas superan 10, suele ser la de más tiempo. Certificás en una y presentás en la otorgante.' },
      { q: '¿Cuentan los años de monotributo?', a: 'Sí, como años en ANSES dentro del sistema de reciprocidad.' },
    ],
    fuentes: [
      { titulo: 'Régimen de reciprocidad jubilatoria (Res. SSS 363/81)', url: 'https://www.caja-abogados.org.ar/wp-content/uploads/2023/01/REGIMEN-DE-RECIPROCIDAD-JUBILATORIA.pdf' },
      { titulo: 'argentina.gob.ar: reconocimiento de servicios en ANSES', url: 'https://www.argentina.gob.ar/servicio/tramitar-reconocimiento-de-servicios-en-anses' },
      { titulo: 'Ley 24.241 (texto actualizado), InfoLEG', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
    ],
    relacionadas: ['regimen-general', 'docentes-cordoba-57', 'autonomos-monotributistas'],
  },
  {
    slug: 'monotributo-cuanto-cobras',
    docs: ['autonomos-y-monotributistas'],
    verificado: '2026-12-15',
    tema: 'aportes',
    nombreCorto: 'Monotributo y haber',
    h1: 'Jubilación con monotributo: qué parte del haber te reconoce la ley',
    metaTitle: 'Jubilación monotributo: qué cobrás (PBU y mínimo)',
    description:
      'Por qué años solo de monotributo suelen dar el haber mínimo garantizado, sin PC ni PAP, y qué cambia si también aportaste como autónomo o en relación de dependencia.',
    keywords: ['cuánto cobra monotributista jubilado', 'jubilación monotributo haber mínimo', 'Ley 26.565 PBU', 'monotributo jubilación ANSES', 'solo monotributo jubilación'],
    bajada:
      'Cada mes pagado de monotributo cuenta como aporte, pero la ley limita cómo se arma el haber si todos tus años son monotributo. No hay una cifra única: depende de PBU, mínimo vigente y si hubo otros regímenes.',
    secciones: [
      {
        titulo: 'Requisitos (iguales al régimen general)',
        items: [
          L('60 años las mujeres, 65 los varones y 30 años de aportes.', 1),
          L('Compensación de edad: 2 años de más por cada año de aportes que falte.', 1),
        ],
      },
      {
        titulo: 'Qué haber arma el monotributo solo',
        items: [
          L('Por períodos de monotributo la ley da derecho a la PBU (y prestaciones calculadas sobre la PBU), no a la PC ni a la PAP.', 6),
          L('Se aplica el haber mínimo garantizado; quien se jubila solo con años de monotributo suele cobrar cerca del haber mínimo vigente del mes.', 6),
          L('El componente previsional del monotributo es bajo: cada mes pagado cuenta, pero no construye PC/PAP como un autónomo en categoría alta.', 4),
        ],
      },
      {
        titulo: 'Cómo mejorar el haber',
        items: [
          L('Aportar también como autónomo en categorías más altas aumenta el promedio que usa PC y PAP (orientación, no cálculo oficial).', 1),
          L('Revisá en SICAM (ARCA) que no falten meses impagos.', 1),
        ],
      },
    ],
    errores: [
      'Esperar un haber alto con 30 años solo en categoría A de monotributo.',
      'Contar dos veces meses en los que fuiste empleado y monotributista a la vez.',
      'No regularizar deudas de autónomo antes del trámite cuando ANSES indica plan de facilidades.',
    ],
    faq: [
      { q: '¿Los monotributistas cobran el mínimo?', a: 'En general, si todos los años son monotributo, el haber queda cerca del mínimo garantizado porque no hay PC ni PAP. ANSES liquida con la PBU del mes.' },
      { q: '¿Puedo sumar años de empleo en blanco?', a: 'Sí. Esos años sí aportan PC y PAP y cambian el resultado frente a solo monotributo.' },
    ],
    fuentes: [
      { titulo: 'ANSES: monotributistas y autónomos', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/monotributistas-y-autonomos' },
      { titulo: 'Ley 24.241 (texto actualizado), InfoLEG', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
      { titulo: 'ARCA: categorías y aportes de autónomos 2026', url: 'https://www.arca.gob.ar/autonomos/categorias-y-aportes/2026.asp' },
      { titulo: 'ARCA: valores autónomos desde noviembre de 2026', url: 'https://www.arca.gob.ar/autonomos/documentos/Valores-autonomos-desde-noviembre-2026.pdf' },
      { titulo: 'ARCA: categorías del monotributo', url: 'https://arca.gob.ar/monotributo/categorias.asp' },
      { titulo: 'Ley 26.565 (monotributo y SIPA)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-26565-161802/texto' },
    ],
    relacionadas: ['autonomos-monotributistas', 'regimen-general', 'reciprocidad-caja-otorgante'],
  },
  {
    slug: 'puam-requisitos-monto',
    docs: ['puam'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'PUAM 2026',
    h1: 'PUAM 2026: requisitos, monto y diferencia con la jubilación',
    metaTitle: 'PUAM 2026: requisitos y cuánto paga (80% mínimo)',
    description:
      'Pensión Universal para el Adulto Mayor desde los 65 sin otra jubilación. Residencia, evaluación socioeconómica, incompatibilidad con trabajar y vínculo con moratoria.',
    keywords: ['PUAM 2026', 'requisitos PUAM', 'monto PUAM diciembre 2026', 'pensión adulto mayor', 'PUAM vs moratoria'],
    bajada:
      'La PUAM es para quien cumplió 65 y no tiene derecho a jubilación ni pensión. Paga el 80% del haber mínimo del mes (se actualiza por resolución). No reemplaza una jubilación si podés obtenerla.',
    secciones: [
      {
        titulo: 'Qué es',
        items: [
          L('Pensión para personas de 65 años o más sin ninguna jubilación ni pensión.', 1),
          L('Incluye PAMI y asignaciones familiares según las condiciones de ANSES.', 1),
        ],
      },
      {
        titulo: 'Requisitos',
        items: [
          L('65 años o más (varones y mujeres).', 1),
          L('Argentino o naturalizado con 10 años de residencia antes de pedirla, o extranjero con 20 años de residencia.', 1),
          L('No cobrar ni tener derecho a otra jubilación, pensión ni seguro de desempleo; mantener residencia en el país.', 1),
          L('Evaluación socioeconómica y patrimonial.', 4),
        ],
      },
      {
        titulo: 'Cuánto paga',
        items: [
          L('El 80% del haber mínimo según la Ley 27.260.', 2),
          L('El monto del mes se publica por resolución de ANSES (diciembre de 2026: ver Res. ANSES 327/2026 en la fuente oficial).', 3),
          L('Cobra el bono cuando corresponda según las normas del mes.', 1),
        ],
      },
      {
        titulo: 'Trabajo y relación con moratoria',
        items: [
          L('Incompatible con trabajar, salvo bajo monotributo social.', 2),
          L('Entre 60 y 64, las mujeres sin aportes suelen mirar tareas de cuidado y moratoria 24.476; la PUAM es desde 65.', 1),
          L('La jubilación por moratoria, si se obtiene, paga el haber contributivo (al menos el mínimo) menos cuotas; la PUAM paga el 80% del mínimo.', 1),
        ],
      },
    ],
    errores: [
      'Pedir PUAM teniendo derecho a jubilación por reciprocidad o convenio sin revisar antes.',
      'Seguir trabajando en blanco después de otorgada (fuera del monotributo social).',
      'Elegir PUAM sin comparar con moratoria cuando todavía se pueden completar años contributivos.',
    ],
    faq: [
      { q: '¿Desde qué edad se pide la PUAM?', a: 'Desde los 65 años, hombres y mujeres, si no tenés otra jubilación ni pensión y cumplís residencia y evaluación.' },
      { q: '¿La PUAM paga lo mismo que una jubilación mínima?', a: 'No: la ley fija el 80% del haber mínimo. El número exacto del mes está en la resolución de movilidad de ANSES.' },
    ],
    fuentes: [
      { titulo: 'argentina.gob.ar: tramitar la PUAM', url: 'https://www.argentina.gob.ar/servicio/tramitar-la-pension-universal-para-adulto-mayor-puam' },
      { titulo: 'Ley 27.260 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-27260-263691/actualizacion' },
      { titulo: 'Resolución ANSES 327/2026 (Boletín Oficial)', url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/351086/20261201' },
      { titulo: 'Derecho Fácil: PUAM', url: 'https://www.argentina.gob.ar/justicia/derechofacil/leysimple/pension-universal-para-el-adulto-mayor' },
    ],
    relacionadas: ['moratoria-plan-de-pagos', 'regimen-general', 'mujeres-con-hijos', 'haber-minimo-bono-diciembre-2026'],
  },
  {
    slug: 'pension-por-fallecimiento-requisitos',
    docs: ['pension-por-fallecimiento'],
    verificado: '2026-12-12',
    tema: 'familiar',
    nombreCorto: 'Pensión por fallecimiento',
    h1: 'Pensión por fallecimiento (viudez): quién cobra, requisitos y porcentajes',
    metaTitle: 'Pensión por fallecimiento: quién cobra y qué porcentaje',
    description:
      'Quién puede pedir la pensión (cónyuge, conviviente, hijos), cuánto se cobra sobre el haber del fallecido y qué se exige si era jubilado o trabajaba. Fuentes oficiales.',
    keywords: ['pensión por fallecimiento', 'pensión viudez ANSES', 'pensión conviviente años de convivencia', 'porcentaje pensión 70%', 'pensión derivada jubilado'],
    bajada:
      'Cuando muere un jubilado o un trabajador con aportes, su familia puede tener derecho a una pensión. Acá está quién califica y qué porcentaje del haber corresponde, según la Ley 24.241 y argentina.gob.ar. Es orientación: ANSES define cada caso.',
    secciones: [
      {
        titulo: 'Quién puede cobrarla',
        items: [
          L('Cónyuge (viuda o viudo).', 1, 2),
          L('Conviviente: tiene que probar 5 años de convivencia antes del fallecimiento, o 2 años si tienen hijos reconocidos por ambos.', 1, 2),
          L('Hijos solteros menores de 18 años que no cobren otra prestación. Sin límite de edad si están incapacitados para trabajar y estaban a cargo.', 1, 2),
        ],
      },
      {
        titulo: 'Qué porcentaje se cobra',
        parrafos: [L('Son porcentajes sobre el haber de la persona fallecida, según el art. 98 de la Ley 24.241.', 1)],
        items: [
          L('70% para cónyuge o conviviente si no hay hijos con derecho.', 1),
          L('50% para cónyuge o conviviente si hay hijos con derecho, más 20% para cada hijo.', 1),
          L('Si no hay cónyuge o conviviente, el 50% se reparte entre los hijos. La suma nunca supera el 100%.', 1),
        ],
      },
      {
        titulo: 'Si la persona fallecida era jubilada',
        items: [
          L('Se pide pasados 10 días hábiles del fallecimiento.', 2),
          L('Cónyuge o conviviente pueden hacerlo por Mi ANSES dentro de los 6 meses.', 2),
        ],
      },
      {
        titulo: 'Si la persona fallecida trabajaba',
        parrafos: [L('Tenía que cumplir alguna de estas condiciones:', 3)],
        items: [
          L('30 años de aportes; o', 3),
          L('aportante regular: 30 meses de aportes en los últimos 36; o', 3),
          L('aportante irregular con derecho: 18 meses en los últimos 36, o 12 meses en los últimos 60 y la mitad de los años exigidos.', 3),
          L('Si no cumplía, el familiar puede completar años con moratoria.', 3),
        ],
      },
    ],
    errores: [
      'Convivientes: no reunir pruebas de la convivencia. La ley exige acreditar 5 años (o 2 con hijos reconocidos por ambos).',
      'Asumir que la pensión es igual al haber completo: depende de quiénes sean los beneficiarios (70%, 50% o 20% por hijo).',
      'No revisar si la persona fallecida cumplía el mínimo de aportes cuando trabajaba: ahí puede entrar la moratoria.',
    ],
    faq: [
      { q: '¿Cuántos años de convivencia piden para cobrar la pensión?', a: 'Según la Ley 24.241 y argentina.gob.ar, 5 años de convivencia antes del fallecimiento, o 2 años si tienen hijos reconocidos por ambos.' },
      { q: '¿Qué porcentaje cobra la viuda o el viudo?', a: 'El 70% del haber del fallecido si no hay hijos con derecho; el 50% si los hay (y 20% para cada hijo). ANSES calcula el monto en cada caso.' },
      { q: '¿Cuánto tiempo tengo para pedirla por Mi ANSES si era jubilado?', a: 'Se pide pasados 10 días hábiles del fallecimiento y, para hacerlo por Mi ANSES, cónyuge o conviviente tienen 6 meses según argentina.gob.ar.' },
    ],
    fuentes: [
      { titulo: 'Ley 24.241, arts. 53 y 98 (Infoleg)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
      { titulo: 'argentina.gob.ar: pensión derivada por fallecimiento de un jubilado', url: 'https://www.argentina.gob.ar/servicio/tramitar-la-pension-derivada-por-fallecimiento-de-un-jubilado' },
      { titulo: 'argentina.gob.ar: pensión por fallecimiento de un trabajador', url: 'https://www.argentina.gob.ar/servicio/solicitar-la-pension-por-fallecimiento-de-un-trabajador' },
    ],
    relacionadas: ['moratoria-24-476-por-edad', 'regimen-general', 'como-iniciar-jubilacion-anses-turno-documentos'],
  },
  {
    slug: 'haber-minimo-bono-diciembre-2026',
    docs: ['montos-vigentes'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'Haber mínimo y bono (dic. 2026)',
    h1: 'Haber mínimo, PUAM y bono de diciembre de 2026: montos vigentes en ANSES',
    metaTitle: 'Haber mínimo y bono diciembre 2026: montos ANSES',
    description:
      'Haber mínimo, máximo, PBU y PUAM de diciembre de 2026 según la Resolución ANSES 327/2026, y cómo funciona el bono del Decreto 1432/2026. Montos de un solo mes.',
    keywords: ['haber mínimo diciembre 2026', 'bono jubilados diciembre 2026', 'PUAM diciembre 2026', 'Resolución ANSES 327/2026', 'Decreto 1432/2026'],
    bajada:
      'Estos son los montos de diciembre de 2026, tomados del Boletín Oficial. Cambian todos los meses por la movilidad, así que sirven solo para ese mes: para enero de 2027 va a haber una nueva resolución de ANSES. El monto exacto que cobra cada persona lo define ANSES.',
    secciones: [
      {
        titulo: 'Montos desde diciembre de 2026 (Resolución ANSES 327/2026)',
        items: [
          L('Haber mínimo garantizado: $453.796,70 por mes.', 1, 2),
          L('Haber máximo: $3.053.622,04.', 1, 2),
          L('PBU (Prestación Básica Universal): $207.591,27.', 1, 2),
          L('PUAM (Pensión Universal para el Adulto Mayor): $363.037,36, que es el 80% del haber mínimo.', 1, 2),
          L('La movilidad de diciembre de 2026 fue 2,17%, calculada sobre el IPC de octubre de 2026.', 1),
        ],
      },
      {
        titulo: 'Bono de diciembre de 2026 (Decreto 1432/2026)',
        items: [
          L('El decreto fija un bono de hasta $70.000 que se paga en diciembre de 2026.', 3),
          L('Lo cobran jubilados y pensionados de ANSES, titulares de PUAM y de pensiones no contributivas.', 3),
          L('Si cobrás el haber mínimo o menos, cobrás el bono entero. Si cobrás más, el bono completa hasta el haber mínimo más $70.000, o sea hasta $523.796,70 en diciembre de 2026.', 3),
          L('Es solo de diciembre: cada bono sale por un decreto nuevo y no se paga automáticamente en los meses siguientes.', 3),
        ],
      },
      {
        titulo: 'Cómo se actualizan los haberes',
        items: [
          L('Desde el DNU 274/2024 (art. 32 de la Ley 24.241), los haberes se actualizan todos los meses por la inflación (IPC de INDEC) de dos meses antes.', 4),
          L('La movilidad nunca puede bajar el haber.', 4),
        ],
      },
      {
        titulo: 'Qué pasa en enero de 2027',
        items: [
          L('Los montos de enero de 2027 los fija una nueva resolución de ANSES. Esta guía no los incluye: revisalos en el Boletín Oficial cuando se publique.', 1),
        ],
      },
    ],
    errores: [
      'Pensar que el haber mínimo es lo que cobra todo el mundo: cada persona cobra según su historia de aportes, con piso en el mínimo y techo en el máximo.',
      'Tomar estos montos como vigentes después de diciembre de 2026: cambian todos los meses.',
      'Confundir la PBU con la jubilación: la PBU es solo una parte del haber.',
      'Creer que el bono se repite todos los meses: cada bono se fija por un decreto.',
    ],
    faq: [
      { q: '¿Cuál es el haber mínimo de diciembre de 2026?', a: 'Según la Resolución ANSES 327/2026, el haber mínimo garantizado es de $453.796,70 por mes. Es un monto de diciembre de 2026 y cambia con la movilidad.' },
      { q: '¿Cuánto es el bono de diciembre de 2026?', a: 'El Decreto 1432/2026 fija un bono de hasta $70.000 solo para diciembre de 2026. Quien cobra más que el mínimo recibe lo que falta para llegar a $523.796,70.' },
      { q: '¿Cuánto paga la PUAM en diciembre de 2026?', a: 'La Resolución ANSES 327/2026 fija la PUAM en $363.037,36, el 80% del haber mínimo, más el bono si corresponde.' },
    ],
    fuentes: [
      { titulo: 'Resolución ANSES 327/2026 (Boletín Oficial, 01/12/2026)', url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/351086/20261201' },
      { titulo: 'argentina.gob.ar: Resolución ANSES 327/2026', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-327-2026-432767' },
      { titulo: 'Decreto 1432/2026 (Boletín Oficial, 30/11/2026)', url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/351018/20261130' },
      { titulo: 'Ley 24.241 (texto actualizado)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24241-639/actualizacion' },
    ],
    relacionadas: ['puam-requisitos-monto', 'monotributo-cuanto-cobras', 'regimen-general'],
  },
  {
    slug: 'como-iniciar-jubilacion-anses-turno-documentos',
    docs: ['tramite-jubilacion-anses'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'Cómo iniciar la jubilación',
    h1: 'Cómo iniciar la jubilación en ANSES: Mi ANSES, turno y documentación',
    metaTitle: 'Cómo iniciar la jubilación en ANSES: turno y documentos',
    description:
      'Paso a paso para empezar el trámite: Clave de la Seguridad Social, historia laboral, certificación de servicios, turno y qué llevar. El trámite es gratuito.',
    keywords: ['cómo jubilarse ANSES', 'turno ANSES jubilación', 'documentación jubilación', 'historia laboral Mi ANSES', 'reconocimiento de servicios'],
    bajada:
      'Antes de sacar turno conviene revisar tus aportes y juntar pruebas de lo que falte. Esta guía resume los pasos que publican ANSES y argentina.gob.ar. Las páginas oficiales no informan un plazo de resolución, así que no prometemos tiempos.',
    secciones: [
      {
        titulo: 'Paso 0: CUIL y Clave de la Seguridad Social',
        items: [
          L('Para casi todo necesitás tu CUIL y la Clave de la Seguridad Social, que se crea en Mi ANSES.', 1),
        ],
      },
      {
        titulo: 'Paso 1: revisá tu historia laboral',
        items: [
          L('En Mi ANSES: Trabajo > Consultar Historia Laboral. Muestra los aportes que declararon tus empleadores, tus pagos como autónomo o monotributista y la información de provincias transferidas.', 2),
          L('Ese cálculo es solo informativo. Para certificarlo oficialmente hay que pedir un Reconocimiento de Servicios.', 2),
          L('Revisá también que tus datos personales y familiares (hijos, cónyuge) estén bien cargados.', 2),
        ],
      },
      {
        titulo: 'Paso 2: si faltan aportes, juntá pruebas',
        items: [
          L('La certificación de servicios la da cada empleador y el empleador tiene que entregarla dentro de los 30 días de terminada la relación laboral.', 3),
          L('Si la empresa cerró o no te la da, se pueden presentar recibos de sueldo, comprobantes de obra social, telegramas reclamando aportes o una declaración jurada.'),
        ],
      },
      {
        titulo: 'Paso 3: Reconocimiento de Servicios (opcional)',
        items: [
          L('Es una resolución firmada por ANSES que certifica tus aportes en el ámbito nacional. Se puede pedir en cualquier momento de la vida laboral, por Atención Virtual o con turno.', 4),
        ],
      },
      {
        titulo: 'Paso 4: turno y qué llevar',
        items: [
          L('Sacá turno por internet en cualquier oficina de ANSES.', 5),
          L('Llevá tu DNI, el formulario PS 6.18 (Solicitud de prestaciones previsionales) y la documentación de aportes faltantes.', 6),
          L('Mujeres con hijos: partidas de nacimiento, CUD si hay un hijo con discapacidad y sentencia de adopción si corresponde, para tareas de cuidado.', 6),
          L('Si tenés aportes en regímenes especiales (docente, insalubre, etc.), llevá las certificaciones de esa actividad.', 6),
          L('El trámite es gratuito.', 6),
        ],
      },
      {
        titulo: 'Apoderados y gestores',
        items: [
          L('Podés nombrar un apoderado ante ANSES: familiares, tutores o curadores, abogados y gestores registrados en ANSES, o representantes consulares. Se usa la Carta Poder PS 6.4 y el apoderado tiene que ser mayor de 18 años.', 7),
        ],
      },
    ],
    errores: [
      'Esperar a cumplir la edad para recién mirar la historia laboral.',
      'Dar por hecho que el empleador aportó: verificalo en Mi ANSES.',
      'Darle tu clave de la Seguridad Social a desconocidos o pagarle a gestores que no estén registrados en ANSES.',
      'No avisar de aportes en cajas provinciales o profesionales.',
    ],
    faq: [
      { q: '¿Se paga por iniciar la jubilación en ANSES?', a: 'No: el trámite es gratuito según ANSES. Si nombrás a un apoderado, tiene que ser alguien registrado en ANSES si es abogado o gestor.' },
      { q: '¿Qué llevo al turno de ANSES para jubilarme?', a: 'DNI, el formulario PS 6.18 y la documentación de los aportes que falten. Según el caso, también partidas de nacimiento, CUD o certificaciones de regímenes especiales.' },
      { q: '¿Cuánto tarda la resolución de la jubilación?', a: 'Las páginas oficiales consultadas no publican un plazo, así que no podemos darte uno. Lo mejor es empezar a juntar papeles uno o dos años antes de cumplir la edad.' },
    ],
    fuentes: [
      { titulo: 'Mi ANSES', url: 'https://www.anses.gob.ar/mi-anses' },
      { titulo: 'argentina.gob.ar: consultar tu historia laboral', url: 'https://www.argentina.gob.ar/servicio/consultar-tu-historia-laboral' },
      { titulo: 'argentina.gob.ar: obtener la certificación de servicios', url: 'https://www.argentina.gob.ar/servicio/obtener-la-certificacion-de-servicios' },
      { titulo: 'argentina.gob.ar: reconocimiento de servicios en ANSES', url: 'https://www.argentina.gob.ar/servicio/tramitar-reconocimiento-de-servicios-en-anses' },
      { titulo: 'argentina.gob.ar: solicitar turnos en ANSES', url: 'https://www.argentina.gob.ar/servicio/solicitar-turnos-en-anses' },
      { titulo: 'ANSES: cómo iniciar mi jubilación', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/como-iniciar-mi-jubilacion' },
      { titulo: 'argentina.gob.ar: designar un apoderado', url: 'https://www.argentina.gob.ar/servicio/designar-un-apoderado-para-titulares-de-jubilaciones-yo-pensiones' },
    ],
    relacionadas: ['regimen-general', 'moratoria-24-476-por-edad', 'tareas-cuidado-adopcion-discapacidad'],
  },
  {
    slug: 'retiro-por-invalidez-discapacidad',
    docs: ['invalidez-y-discapacidad'],
    verificado: '2026-12-12',
    tema: 'especial',
    nombreCorto: 'Retiro por invalidez',
    h1: 'Retiro por invalidez y jubilación por discapacidad o ceguera: requisitos',
    metaTitle: 'Retiro por invalidez y jubilación por discapacidad',
    description:
      'Incapacidad del 66% o más, aportes requeridos y qué pasa si trabajás. También la jubilación por discapacidad (Ley 20.475) y por ceguera (Ley 20.888).',
    keywords: ['retiro por invalidez', 'retiro por invalidez ANSES requisitos', 'incapacidad 66%', 'jubilación por discapacidad', 'jubilación ceguera'],
    bajada:
      'Son tres vías distintas: el retiro por invalidez (para quien no llegó a la edad jubilatoria), la jubilación de trabajadores con discapacidad y la de personas con ceguera. Acá están los requisitos que publican la ley, ANSES y argentina.gob.ar. La evaluación médica y la condición de aportante las define ANSES.',
    secciones: [
      {
        titulo: 'Retiro por invalidez',
        items: [
          L('Es para quien tiene una incapacidad física o intelectual del 66% o más, definida por una comisión o junta médica.', 1, 2),
          L('No tiene que haber llegado a la edad jubilatoria.', 2),
          L('Tiene que ser aportante regular o aportante irregular con derecho.', 2),
          L('Es incompatible con trabajar en relación de dependencia.', 2),
          L('Se pide por Atención Virtual (opción Retiro por Invalidez) o con turno, con el formulario PS 6.284, estudios y certificados médicos originales.', 2),
        ],
      },
      {
        titulo: 'Jubilación de trabajadores con discapacidad (Ley 20.475)',
        items: [
          L('Según ANSES: 45 años de edad en relación de dependencia o 50 como autónomo, con 20 años de aportes, y haber trabajado los últimos 10 años con una disminución de capacidad mayor al 33%.', 3),
        ],
      },
      {
        titulo: 'Jubilación por ceguera (Ley 20.888)',
        items: [
          L('La ley dice que quien tiene ceguera congénita puede jubilarse a los 45 años de edad y/o 20 años de servicio. También cubre a quien adquirió la ceguera 5 años antes de llegar a esos topes.', 4),
          L('argentina.gob.ar lo explica como 45 años de edad o 20 años de aportes. A verificar con ANSES si exige las dos condiciones o una sola en cada caso.', 5),
        ],
      },
    ],
    errores: [
      'Pedir una prestación sin revisar antes la condición de aportante: puede definir cuál vía te corresponde.',
      'Dejar de aportar estando enfermo sin consultar: puede afectar la condición de aportante. Consultalo con ANSES.',
      'Trabajar en relación de dependencia con un retiro por invalidez, que es incompatible.',
    ],
    faq: [
      { q: '¿Qué porcentaje de incapacidad se necesita para el retiro por invalidez?', a: '66% o más, definido por una comisión o junta médica, según la Ley 24.241 (art. 48) y argentina.gob.ar.' },
      { q: '¿Puedo trabajar si cobro un retiro por invalidez?', a: 'No en relación de dependencia: según argentina.gob.ar, el retiro por invalidez es incompatible con ese tipo de trabajo.' },
    ],
    fuentes: [
      { titulo: 'Ley 24.241, art. 48 (Infoleg)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
      { titulo: 'argentina.gob.ar: obtener el retiro por invalidez', url: 'https://www.argentina.gob.ar/servicio/obtener-el-retiro-por-invalidez' },
      { titulo: 'ANSES: jubilación de trabajadoras o trabajadores con discapacidad', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/trabajadores-con-discapacidad/jubilacion-trabajadoras-o-trabajadores-minusvalidos' },
      { titulo: 'Ley 20.888 (jubilación por ceguera)', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-20888-109620/texto' },
      { titulo: 'argentina.gob.ar: jubilación para trabajadores con ceguera', url: 'https://www.argentina.gob.ar/servicio/solicitar-la-jubilacion-para-trabajadores-con-ceguera' },
    ],
    relacionadas: ['como-iniciar-jubilacion-anses-turno-documentos', 'jubilado-seguir-trabajando', 'pension-por-fallecimiento-requisitos'],
  },
  {
    slug: 'jubilacion-aportes-exterior-convenios',
    docs: ['convenios-internacionales'],
    verificado: '2026-12-15',
    tema: 'aportes',
    nombreCorto: 'Aportes en el exterior',
    h1: 'Jubilación con aportes en el exterior: convenios internacionales de ANSES',
    metaTitle: 'Jubilación con aportes en el exterior: convenios ANSES',
    description:
      'Si trabajaste en otro país, los convenios permiten sumar años para llegar al mínimo. Países con convenio, dónde se pide y quién paga cada parte.',
    keywords: ['jubilación aportes exterior', 'convenio internacional ANSES', 'jubilación España Argentina', 'convenio MERCOSUR jubilación', 'totalización de aportes'],
    bajada:
      'Si aportaste en Argentina y en otro país con convenio, los años se suman para alcanzar el mínimo, y cada país paga la parte proporcional a lo que cotizaste allí. Esta guía resume la información de ANSES y argentina.gob.ar. Verificá siempre tu caso con el organismo de cada país.',
    secciones: [
      {
        titulo: 'Para qué sirven los convenios',
        items: [
          L('Permiten sumar (totalizar) los años de los dos países para llegar al mínimo. Cada país paga la parte proporcional a lo que trabajaste allí.', 1),
          L('Ejemplo simulado: 15 años en Argentina y 15 en España; cada país paga su proporción.', 1),
          L('ANSES liquida la parte argentina; no calcula la parte española ni la de otro país.', 1),
        ],
      },
      {
        titulo: 'Países con convenio',
        items: [
          L('Bilaterales: Bélgica, Bolivia, Brasil, Chile, Colombia, Corea del Sur, Ecuador, El Salvador, Eslovenia, España, Francia, Grecia, Israel, Italia, Luxemburgo, Paraguay, Perú, Portugal, República Dominicana y Uruguay.', 1),
          L('Multilaterales: Convenio Iberoamericano de Seguridad Social (1978), Acuerdo Multilateral del MERCOSUR (vigente desde el 1/6/2005) y Convenio Multilateral Iberoamericano (vigente para Argentina desde el 1/8/2016).', 1),
          L('Si tu país no figura en la lista de ANSES, no hay totalización: cada país aplica sus reglas por separado.', 1),
        ],
      },
      {
        titulo: 'Dónde se pide',
        items: [
          L('La documentación se presenta ante el organismo del lugar de residencia o del último país donde hubo aportes con convenio. No se inicia en consulados.', 3),
          L('En Argentina (AMBA): UDAI Organismos Externos, Perón 332, CABA, de 8 a 14 h. En el interior, cualquier oficina de ANSES con turno.', 1),
          L('Desde el exterior: contacto de ANSES para residentes, +54 11 4015 5825 y ResidentesExterior@anses.gob.ar.', 1),
          L('España: si vivís en Argentina, se pide en ANSES; si vivís en España, en un Centro de Atención e Información de la Seguridad Social del INSS (o el Instituto Social de la Marina si eras trabajador del mar). Si vivís en un tercer país, se pide donde estuviste asegurado por última vez.', 2),
        ],
      },
      {
        titulo: 'Qué juntar',
        items: [
          L('Los certificados de trabajo y aportes del otro país, por ejemplo la vida laboral en España.', 1),
        ],
      },
    ],
    errores: [
      'Creer que hay que tener los años mínimos en cada país: los años se suman.',
      'No pedir la parte del otro país: se inicia en un solo organismo, pero cada país paga su parte.',
      'Ir al consulado: ninguna fuente oficial consultada lo menciona como vía de inicio.',
    ],
    faq: [
      { q: '¿Puedo sumar aportes de España y de Argentina para jubilarme?', a: 'Sí: hay convenio con España. Los años se suman para llegar al mínimo y cada país paga la parte proporcional a lo cotizado allí, según ANSES.' },
      { q: '¿Dónde inicio el trámite si viví en otro país?', a: 'Ante el organismo del lugar donde vivís o del último país donde hubo aportes con convenio, según argentina.gob.ar. No se inicia en consulados.' },
    ],
    fuentes: [
      { titulo: 'ANSES: prestaciones por convenio internacional', url: 'https://www.anses.gob.ar/jubilaciones-y-pensiones/regimenes-jubilatorios/como-obtener-mi-jubilacion/prestaciones-por-convenio-internacional' },
      { titulo: 'Seguridad Social de España: convenio con Argentina', url: 'https://www.seg-social.es/wps/portal/wss/internet/InformacionUtil/32078/32253/1387/1393?changeLanguage=es' },
      { titulo: 'argentina.gob.ar: prestaciones por convenio internacional', url: 'https://www.argentina.gob.ar/servicio/tramitar-prestaciones-por-convenio-internacional-de-seguridad-social' },
    ],
    relacionadas: ['regimen-general', 'como-iniciar-jubilacion-anses-turno-documentos', 'reciprocidad-caja-otorgante'],
  },
  {
    slug: 'jubilado-seguir-trabajando',
    docs: ['jubilacion-y-trabajo'],
    verificado: '2026-12-12',
    tema: 'aportes',
    nombreCorto: 'Jubilado que trabaja',
    h1: 'Jubilarse y seguir trabajando: qué es compatible y qué no',
    metaTitle: 'Jubilado que trabaja: compatibilidad y reglas ANSES',
    description:
      'Podés cobrar tu jubilación y volver a trabajar, pero hay excepciones (invalidez, PUAM, tareas insalubres). Intimación a los 70 y qué pasó con la jubilación anticipada.',
    keywords: ['jubilado trabajar', 'compatibilidad jubilación trabajo', 'reingreso laboral jubilado', 'intimación jubilarse 70 años', 'jubilación anticipada'],
    bajada:
      'Quien cobra una jubilación del régimen general puede volver a trabajar, pero hay casos en que no es compatible. Esta guía resume la Ley 24.241, la Ley 27.426 y argentina.gob.ar. Si tenés un régimen especial, confirmá tu caso con ANSES o tu caja.',
    secciones: [
      {
        titulo: 'Régimen general: sí se puede',
        items: [
          L('Quien cobra una jubilación del régimen general puede volver a trabajar en relación de dependencia o como autónomo y cobrar su haber sin límite.', 1, 2),
          L('Tenés que avisar a ANSES (declaración de reingreso) y seguir aportando. Esos aportes no mejoran tu jubilación.', 1),
        ],
      },
      {
        titulo: 'Excepciones',
        items: [
          L('Retiro por invalidez: incompatible con trabajar en relación de dependencia.', 2),
          L('Tareas penosas o insalubres: no podés volver a hacer la tarea que te dio el beneficio; si lo hacés se suspende el haber. Solo podés volver como autónomo.', 1, 2),
          L('Si cobrás una jubilación y trabajás en la administración pública al mismo tiempo, tenés que elegir una de las dos.', 1),
          L('PUAM: incompatible con trabajar, salvo monotributo social.'),
        ],
      },
      {
        titulo: 'Intimación del empleador a jubilarse (Ley 27.426)',
        items: [
          L('El empleador privado puede intimarte a jubilarte recién desde que cumplas 70 años y tengas los requisitos para la PBU. Tiene que mantenerte hasta que obtengas el beneficio, con un máximo de 1 año.', 3),
          L('Vos podés jubilarte antes de los 70 si querés.', 3),
          L('No aplica al sector público.', 3),
        ],
      },
      {
        titulo: 'Jubilación anticipada',
        items: [
          L('El Decreto 674/2021 creó la Prestación Anticipada para desocupados con 30 años de aportes a quienes les faltaban hasta 5 años de edad, y el Decreto 558/2023 la prorrogó 2 años.', 4, 5),
          L('Según medios, se podía pedir hasta el 30/9/2025 y no encontramos una norma posterior que la prorrogue. A verificar si aparece una norma nueva: hoy no hay una jubilación anticipada general.'),
          L('Sí existen regímenes con edad menor, como actividades especiales, tareas insalubres y discapacidad.'),
        ],
      },
      {
        titulo: 'Prestación por edad avanzada',
        items: [
          L('Es para personas de 70 años o más, con 10 años de aportes, de los cuales al menos 5 en los 8 años anteriores al cese. Los autónomos necesitan además 5 años de antigüedad en la afiliación.', 2),
        ],
      },
      {
        titulo: 'Retiros voluntarios y prejubilaciones privadas',
        items: [
          L('Son acuerdos entre la empresa y el trabajador (por ejemplo, pagos mensuales hasta la edad jubilatoria). No son una jubilación ni las otorga ANSES.'),
          L('Verificá si la empresa sigue haciendo aportes mientras dure: si no, te pueden faltar años. A verificar caso por caso con un abogado laboral o previsionalista.'),
        ],
      },
    ],
    errores: [
      'Dejar de trabajar a los 60 o 65 sin tener los 30 años de aportes: quedan menos herramientas para completarlos.',
      'Firmar un retiro voluntario sin pactar los aportes.',
      'No avisar a ANSES del reingreso laboral.',
    ],
    faq: [
      { q: '¿Puedo seguir trabajando si ya cobro la jubilación?', a: 'Sí, en el régimen general: podés trabajar en relación de dependencia o como autónomo y cobrar tu haber. Tenés que avisar a ANSES y seguir aportando, aunque esos aportes no mejoran la jubilación.' },
      { q: '¿Desde qué edad pueden obligarme a jubilarme?', a: 'Según la Ley 27.426, el empleador privado puede intimarte recién desde los 70 años, si reunís los requisitos para la PBU, y debe mantenerte hasta que obtengas el beneficio, con un máximo de 1 año.' },
      { q: '¿Existe hoy la jubilación anticipada?', a: 'La Prestación Anticipada del Decreto 674/2021 se podía pedir hasta el 30/9/2025 según medios y no encontramos una prórroga. Confirmalo con ANSES.' },
    ],
    fuentes: [
      { titulo: 'argentina.gob.ar: volver a la actividad laboral siendo jubilado', url: 'https://www.argentina.gob.ar/servicio/volver-la-actividad-laboral-siendo-jubilado' },
      { titulo: 'Ley 24.241, arts. 34 y 34 bis (Infoleg)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/639/texact.htm' },
      { titulo: 'Ley 27.426 (Infoleg)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/305000-309999/305214/norma.htm' },
      { titulo: 'Decreto 674/2021', url: 'https://www.argentina.gob.ar/normativa/nacional/decreto-674-2021-354718/texto' },
      { titulo: 'Decreto 558/2023 (Boletín Oficial)', url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/297637/20231102' },
    ],
    relacionadas: ['retiro-por-invalidez-discapacidad', 'puam-requisitos-monto', 'regimen-general'],
  },
]

export const slugsGuias = GUIAS.map((g) => g.slug)
export const guiaPorSlug = (slug: string) => GUIAS.find((g) => g.slug === slug)
