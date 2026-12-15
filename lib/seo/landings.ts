/**
 * Guías por régimen o situación (landings SEO).
 * Todo el contenido sale de las fichas de /knowledge (cada una con fecha de verificación y fuentes oficiales).
 * Regla: sin montos en pesos ni plazos inventados. Lo que no está confirmado se marca "A verificar".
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
    relacionadas: ['autonomos-monotributistas', 'moratoria-plan-de-pagos', 'mujeres-con-hijos'],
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
    relacionadas: ['moratoria-plan-de-pagos', 'regimen-general', 'mujeres-con-hijos'],
  },
]

export const slugsGuias = GUIAS.map((g) => g.slug)
export const guiaPorSlug = (slug: string) => GUIAS.find((g) => g.slug === slug)
