import { PROFILE_STORAGE_KEY, SESSION_STORAGE_KEY, sanitizePerfil, type Perfil } from './profile'
import { casos } from './demo-cases'

// Si el navegador rechaza escrituras, mantenemos el último valor durante la navegación interna.
const memoria = new Map<string, string | null>()
export function leer(key: string) {
  if (memoria.has(key)) return memoria.get(key) ?? null
  try {
    return (key === SESSION_STORAGE_KEY ? sessionStorage : localStorage).getItem(key)
  } catch {
    return null
  }
}
export function guardar(key: string, value: string | null) {
  try {
    const storage = key === SESSION_STORAGE_KEY ? sessionStorage : localStorage
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, value)
    memoria.delete(key)
    return true
  } catch {
    memoria.set(key, value)
    return false
  }
}
export function cargarCaso(id = ''): Perfil {
  if (id) return casos[id]?.perfil ?? {}
  try {
    const p = sanitizePerfil(JSON.parse(leer(PROFILE_STORAGE_KEY) ?? 'null'))
    return p.simulado ? {} : p
  } catch {
    return {}
  }
}
export function guardarCaso(p: Perfil) {
  if (p.simulado) return false
  return guardar(PROFILE_STORAGE_KEY, JSON.stringify(sanitizePerfil(p)))
}
export function borrarCaso() {
  const saved = guardar(PROFILE_STORAGE_KEY, null)
  const session = guardar(SESSION_STORAGE_KEY, null)
  return saved && session
}
