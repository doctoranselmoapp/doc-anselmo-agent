/** Origen público del deploy (mismo valor que PRODUCTION_APP_ORIGIN en lib/api-guard.ts; un test los compara). */
export const SITE_URL = 'https://dr-anselmo.apps.grok.bot'
export const SITE_NAME = 'Dr Anselmo'
export const SITE_DESCRIPTION =
  'Orientación previsional independiente para Argentina: revisá tus aportes, qué te falta para jubilarte y qué podés hacer por chat.'

/** Mensaje para compartir. No incluye ningún dato del caso de la persona. */
export function mensajeCompartir(origen: string): string {
  const url = SITE_URL + '/?utm_source=whatsapp&utm_medium=share&utm_campaign=' + encodeURIComponent(origen)
  return (
    'Probé Dr Anselmo, una asesoría independiente con consultas gratuitas limitadas para saber si ya te podés jubilar en Argentina y qué te falta (no es ANSES ni un trámite oficial). Si estás cerca o te faltan aportes, mirá: ' +
    url
  )
}
export function whatsappUrl(origen: string): string {
  return 'https://wa.me/?text=' + encodeURIComponent(mensajeCompartir(origen))
}
