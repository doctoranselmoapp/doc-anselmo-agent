/**
 * Configuración de cobros. Cambiá el precio acá: es la única fuente de verdad (web, checkout y validación).
 * Supuesto: pago único en pesos, acceso por PASE_DIAS desde la aprobación del pago.
 */
export const PRECIO_INFORME_ARS = 9900
export const PASE_DIAS = 21
/** Respuestas con IA por día con el pase (el plan gratis tiene 6). Uso razonable: el proveedor tiene topes. */
export const PASE_LLM_POR_DIA = 100
export const PRODUCTO_ID = 'informe-completo'
export const PRODUCTO_TITULO = 'Dr Anselmo · Asesoría jubilatoria por chat'
export const PRODUCTO_DESCRIPCION =
  'Asesoría jubilatoria por chat con Anselmo durante ' + PASE_DIAS + ' días.'
/** Prefijo de external_reference: solo se aceptan pagos creados por este checkout. */
export const REFERENCIA_PREFIJO = 'anselmo-informe-'

export function formatoPrecio(n = PRECIO_INFORME_ARS) {
  return '$ ' + n.toLocaleString('es-AR', { maximumFractionDigits: 0 })
}

/** Cobros habilitados solo si el servidor tiene MP_ACCESS_TOKEN. Nunca se expone al cliente. */
export function pagosHabilitados(env: Record<string, string | undefined> = process.env) {
  return !!env.MP_ACCESS_TOKEN?.trim()
}
