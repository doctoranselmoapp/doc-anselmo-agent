export const ANSES_OFFICES_URL = 'https://www.anses.gob.ar/oficinas-atencion-al-publico'

type MapsTarget = { lat: number; lon: number } | { address: string }

export function ansesMapsUrl(target: MapsTarget) {
  const query =
    'lat' in target ? `ANSES cerca de ${target.lat},${target.lon}` : 'ANSES cerca de ' + target.address.trim()
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
}
