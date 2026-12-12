// Test unitario del badge. Usa telemetría MOCKEADA solo dentro del test;
// la app nunca genera estos valores.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NebiusModelBadge } from '../components/NebiusModelBadge'
import {
  formatNebiusBadgeText,
  renderNebiusBadgeHtml,
  toNebiusTelemetryJson,
} from '../lib/nebius-open/badge-helper'
import {
  NEBIUS_DEFAULT_BASE_URL,
  computeTokensPerSec,
  getNebiusBaseURL,
  getNebiusConfig,
  getNebiusModelId,
} from '../lib/nebius-open/nebius'

const mockTelemetry = {
  provider: 'nebius-token-factory' as const,
  model: 'mock/test-model',
  latencyMs: 1234,
  completionTokens: 50,
  tokensPerSec: 40.5,
}

test('base URL por defecto es la oficial, sin barra final', () => {
  assert.equal(NEBIUS_DEFAULT_BASE_URL, 'https://api.tokenfactory.nebius.com/v1')
  assert.equal(getNebiusBaseURL({}), 'https://api.tokenfactory.nebius.com/v1')
  assert.equal(getNebiusBaseURL({ NEBIUS_BASE_URL: 'https://api.tokenfactory.nebius.com/v1/' }), 'https://api.tokenfactory.nebius.com/v1')
})

test('NEBIUS_MODEL_ID es la fuente principal; NEBIUS_MODEL solo fallback; sin default hardcodeado', () => {
  assert.equal(getNebiusModelId({ NEBIUS_MODEL_ID: 'org/primary', NEBIUS_MODEL: 'org/legacy' }), 'org/primary')
  assert.equal(getNebiusModelId({ NEBIUS_MODEL: 'org/legacy' }), 'org/legacy')
  assert.equal(getNebiusModelId({}), '')
  assert.throws(() => getNebiusConfig({ NEBIUS_API_KEY: 'x' }), /NEBIUS_MODEL_ID/)
})

test('formato del badge', () => {
  assert.equal(formatNebiusBadgeText(mockTelemetry), 'Nebius Token Factory | mock/test-model | 1234 ms | 40.5 tok/s')
  const json = toNebiusTelemetryJson(mockTelemetry)
  assert.equal(json.latency_ms, 1234)
  assert.doesNotMatch(formatNebiusBadgeText(json), /undefined/)
  assert.match(renderNebiusBadgeHtml(mockTelemetry), /data-nebius-badge="true"/)
})

test('NebiusModelBadge renderiza la telemetría y no renderiza nada sin ella', () => {
  const html = renderToStaticMarkup(createElement(NebiusModelBadge, { telemetry: mockTelemetry }))
  assert.match(html, /Nebius Token Factory \| mock\/test-model \| 1234 ms \| 40.5 tok\/s/)
  assert.equal(renderToStaticMarkup(createElement(NebiusModelBadge, { telemetry: null })), '')
})

test('tokens por segundo desde usage real', () => {
  assert.equal(computeTokensPerSec(50, 1000), 50)
  assert.equal(computeTokensPerSec(null, 1000), null)
  assert.equal(computeTokensPerSec(10, 0), null)
})
