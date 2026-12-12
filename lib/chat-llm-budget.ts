/** Tope global de arranques LLM por instancia (defensa contra abuso a escala). */

const WINDOW_MS = 60_000
const MAX_STARTS_PER_WINDOW = 24

let windowStart = 0
let count = 0

export function resetGlobalLlmBudgetForTests() {
  windowStart = 0
  count = 0
}

export function tryAcquireGlobalLlmSlot(now = Date.now()): boolean {
  if (now - windowStart >= WINDOW_MS) {
    windowStart = now
    count = 0
  }
  if (count >= MAX_STARTS_PER_WINDOW) return false
  count += 1
  return true
}