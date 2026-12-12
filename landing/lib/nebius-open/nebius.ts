// Adaptado de nerdconf/shipmas-starter nebius-open/ts/nebius.ts (MIT License, Copyright (c) 2026 NERDCONF).
// Ver lib/nebius-open/LICENSE-shipmas-starter.
//
// Server-only: usar desde Route Handlers o scripts, nunca desde un componente "use client".

/** URL oficial de Nebius Token Factory (quickstart, sin barra final). */
export const NEBIUS_DEFAULT_BASE_URL = 'https://api.tokenfactory.nebius.com/v1'

const PLACEHOLDER_VALUES = new Set(['your-nebius-api-key', 'your-active-nebius-model-id'])

/** Telemetría real de una llamada a Nebius. Misma forma que el starter oficial. */
export interface NebiusTelemetry {
  provider: 'nebius-token-factory'
  /** Id del modelo tal como viene en la respuesta de Nebius (o el configurado si la respuesta no lo trae). */
  model: string
  /** Tiempo desde el inicio del request hasta el final de la respuesta, en ms. */
  latencyMs: number
  completionTokens?: number | null
  tokensPerSec: number | null
  /** Tiempo hasta el primer token de texto, en ms (extra propio, no lo usa el badge). */
  ttftMs?: number | null
}

export interface NebiusConfig {
  apiKey: string
  baseURL: string
  model: string
}

type Env = Record<string, string | undefined>

function clean(value: string | undefined): string {
  const v = (value ?? '').trim()
  return PLACEHOLDER_VALUES.has(v) ? '' : v
}

export function getNebiusApiKey(env: Env = process.env): string {
  return clean(env.NEBIUS_API_KEY)
}

export function getNebiusBaseURL(env: Env = process.env): string {
  return (env.NEBIUS_BASE_URL?.trim() || NEBIUS_DEFAULT_BASE_URL).replace(/\/+$/, '')
}

/**
 * Id del modelo activo, cargado desde NEBIUS_MODEL_ID (NEBIUS_MODEL solo como
 * fallback legacy). No hay modelo hardcodeado: si falta, devuelve ''.
 */
export function getNebiusModelId(env: Env = process.env): string {
  return clean(env.NEBIUS_MODEL_ID) || clean(env.NEBIUS_MODEL)
}

/** true si hay clave y modelo: se puede llamar a Nebius. */
export function isNebiusConfigured(env: Env = process.env): boolean {
  return Boolean(getNebiusApiKey(env) && getNebiusModelId(env))
}

export function getNebiusConfig(env: Env = process.env): NebiusConfig {
  const apiKey = getNebiusApiKey(env)
  const model = getNebiusModelId(env)
  if (!apiKey) throw new Error('Falta NEBIUS_API_KEY en el entorno.')
  if (!model) {
    throw new Error('Falta NEBIUS_MODEL_ID en el entorno. Elegí un modelo activo del catálogo de Nebius Token Factory.')
  }
  return { apiKey, baseURL: getNebiusBaseURL(env), model }
}

export function computeTokensPerSec(completionTokens: number | null, durationMs: number): number | null {
  if (!completionTokens || completionTokens <= 0 || durationMs <= 0) return null
  return Number(((completionTokens / durationMs) * 1000).toFixed(1))
}
