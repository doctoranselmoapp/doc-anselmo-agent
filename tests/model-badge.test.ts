// Badge genérico (Groq / Nebius) y capa de proveedor. Telemetría MOCKEADA solo en el test.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ModelBadge } from '../components/ModelBadge'
import { GROQ_DEFAULT_BASE_URL, GROQ_DEFAULT_MODEL_ID, getModelChain, resolveLlmStatus } from '../lib/llm/provider'
import { formatModelBadgeText } from '../lib/llm/telemetry'

const groq = { provider: 'groq' as const, model: 'openai/gpt-oss-120b', latencyMs: 812, completionTokens: 300, tokensPerSec: 450 }

test('texto del badge de Groq', () => {
  assert.equal(formatModelBadgeText(groq), 'Groq | openai/gpt-oss-120b | 812 ms | 450 tok/s')
  assert.equal(formatModelBadgeText({ ...groq, tokensPerSec: null }), 'Groq | openai/gpt-oss-120b | 812 ms')
})

test('ModelBadge: Groq con su estilo, Nebius con NebiusModelBadge, nada sin telemetría', () => {
  assert.match(renderToStaticMarkup(createElement(ModelBadge, { telemetry: groq })), /data-model-badge="groq"[^>]*>Groq \| openai\/gpt-oss-120b \| 812 ms \| 450 tok\/s/)
  const nebius = renderToStaticMarkup(createElement(ModelBadge, { telemetry: { provider: 'nebius-token-factory', model: 'm/x', latencyMs: 10, tokensPerSec: 5 } }))
  assert.match(nebius, /data-nebius-badge="true"/)
  assert.match(nebius, /Nebius Token Factory \| m\/x \| 10 ms \| 5 tok\/s/)
  assert.equal(renderToStaticMarkup(createElement(ModelBadge, { telemetry: null })), '')
})

test('selección de proveedor', () => {
  assert.equal(resolveLlmStatus({}).mode, 'demo')
  const g = resolveLlmStatus({ GROQ_API_KEY: 'k' })
  assert.equal(g.mode, 'groq')
  if (g.mode === 'groq') {
    assert.equal(g.model, GROQ_DEFAULT_MODEL_ID)
    assert.equal(g.fallbackModel, 'openai/gpt-oss-20b')
    assert.equal(g.baseURL, GROQ_DEFAULT_BASE_URL)
  }
  assert.equal(resolveLlmStatus({ GROQ_API_KEY: 'k', LLM_PROVIDER: 'demo' }).mode, 'demo')
  assert.equal(resolveLlmStatus({ NEBIUS_API_KEY: 'k', NEBIUS_MODEL_ID: 'm' }).mode, 'nebius')
  assert.equal(resolveLlmStatus({ LLM_PROVIDER: 'nebius', NEBIUS_API_KEY: 'k' }).mode, 'demo')
  assert.equal(resolveLlmStatus({ LLM_PROVIDER: 'groq' }).mode, 'demo')
  const custom = resolveLlmStatus({ GROQ_API_KEY: 'k', GROQ_MODEL_ID: 'openai/gpt-oss-20b', GROQ_BASE_URL: 'https://x.test/v1/' })
  assert.equal(custom.mode === 'groq' && custom.fallbackModel, null)
  assert.equal(custom.mode === 'groq' && custom.baseURL, 'https://x.test/v1')
  assert.deepEqual(getModelChain({ GROQ_API_KEY: 'k' }).map(m => m.modelId), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'])
  assert.deepEqual(
    getModelChain({ GROQ_API_KEY: 'k', NEBIUS_API_KEY: 'nk', NEBIUS_MODEL_ID: 'openai/gpt-oss-120b' }).map(m => [
      m.provider,
      m.modelId,
      m.tier,
    ]),
    [
      ['groq', 'openai/gpt-oss-120b', 'substantive'],
      ['nebius-token-factory', 'openai/gpt-oss-120b', 'substantive'],
      ['groq', 'openai/gpt-oss-20b', 'compact'],
    ],
  )
  assert.deepEqual(getModelChain({}), [])
})
