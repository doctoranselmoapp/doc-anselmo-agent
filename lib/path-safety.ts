import { resolve, sep } from 'node:path'

/** Resuelve una ruta relativa solo si queda dentro de baseDir (anti path traversal). */
export function resolveInsideBase(baseDir: string, relativePath: string): string | null {
  if (!relativePath || typeof relativePath !== 'string') return null
  if (relativePath.includes('\0')) return null
  const normalized = relativePath.replace(/\\/g, '/')
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || normalized.includes('..')) return null
  const base = resolve(baseDir)
  const full = resolve(baseDir, relativePath)
  if (full === base) return null
  if (!full.startsWith(base + sep)) return null
  return full
}