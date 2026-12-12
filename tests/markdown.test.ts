import test from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { Respuesta } from '../components/markdown'
test('GFM semántico, sin HTML, imágenes remotas ni protocolos inseguros', () => {
  const text =
    '| Papel | Estado |\n| --- | --- |\n| Recibo | Pendiente |\n\n[mal](javascript:alert) <script>mal</script> ![foto](https://example.org/foto)'
  const html = renderToStaticMarkup(createElement(Respuesta, { text }))
  for (const tag of ['table', 'th', 'td']) assert.match(html, new RegExp('<' + tag + '[ >]'))
  assert.doesNotMatch(html, /javascript:|<script|<img/)
})
