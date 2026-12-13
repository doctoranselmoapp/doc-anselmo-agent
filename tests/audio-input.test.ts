import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AudioInput } from '../components/audio-input'
import {
  audioPrompt,
  mergeTranscript,
  requestMicrophonePermission,
  speechErrorMessage,
  speechRecognitionConstructor,
} from '../lib/audio-input'

test('audioPrompt cambia la instrucción mientras se graba', () => {
  assert.equal(audioPrompt(false), 'apretar para hablarle a anselmo')
  assert.equal(audioPrompt(true), 'apretar para mandar mensaje')
})

test('mergeTranscript transcribe el audio sin borrar el texto existente', () => {
  assert.equal(mergeTranscript('', '  ¿Cuándo me jubilo?  '), '¿Cuándo me jubilo?')
  assert.equal(mergeTranscript('Tengo 62 años', 'y treinta de aportes'), 'Tengo 62 años y treinta de aportes')
  assert.equal(mergeTranscript('Texto existente ', '   '), 'Texto existente')
})

test('mergeTranscript respeta el máximo del cuadro de texto', () => {
  assert.equal(mergeTranscript('', 'a'.repeat(9000)).length, 8000)
  assert.equal(mergeTranscript('1234', '5678', 6), '1234 5')
})

test('speechRecognitionConstructor acepta la API estándar y el prefijo de Chrome', () => {
  const standard = class {}
  const prefixed = class {}
  assert.equal(speechRecognitionConstructor({ SpeechRecognition: standard }), standard)
  assert.equal(speechRecognitionConstructor({ webkitSpeechRecognition: prefixed }), prefixed)
  assert.equal(speechRecognitionConstructor({}), null)
})

test('requestMicrophonePermission pide permiso y libera el micrófono antes de transcribir', async () => {
  const constraints: object[] = []
  let stopped = 0
  await requestMicrophonePermission({
    async getUserMedia(next) {
      constraints.push(next)
      return { getTracks: () => [{ stop: () => stopped++ }, { stop: () => stopped++ }] }
    },
  })
  assert.deepEqual(constraints, [{ audio: true }])
  assert.equal(stopped, 2)
})

test('speechErrorMessage explica permisos y fallas de reconocimiento', () => {
  assert.equal(
    speechErrorMessage('not-allowed'),
    'No se pudo usar el micrófono. Habilitá el permiso del navegador e intentá de nuevo.',
  )
  assert.equal(
    speechErrorMessage('network'),
    'No se pudo transcribir el audio. Revisá tu conexión e intentá de nuevo.',
  )
})

test('AudioInput muestra el botón de micrófono y la instrucción inicial', () => {
  const html = renderToStaticMarkup(
    createElement(AudioInput, {
      value: '',
      disabled: false,
      onChange: () => undefined,
      onSend: () => undefined,
    }),
  )
  assert.match(html, /aria-label="apretar para hablarle a anselmo"/)
  assert.match(html, />apretar para hablarle a anselmo</)
  assert.match(html, /el audio puede ser procesado por su servicio de reconocimiento de voz/i)
  const source = readFileSync(new URL('../components/audio-input.tsx', import.meta.url), 'utf8')
  assert.match(source, /if \(stopping\) return/)
  assert.match(source, /disabled=\{disabled \|\| unavailable \|\| stopping \|\| requesting\}/)
  assert.match(source, /setRequesting\(true\)[\s\S]*setListeningState\(true\)[\s\S]*await requestMicrophonePermission/)
  assert.match(source, /baseText\.current = valueRef\.current/)
})

test('el chat conecta la transcripción con el cuadro de texto y el envío', () => {
  const source = readFileSync(new URL('../components/consulta-chat.tsx', import.meta.url), 'utf8')
  assert.match(source, /<AudioInput/)
  assert.match(source, /onChange=\{escribir\}/)
  assert.match(source, /onSend=\{\(text\) => void send\(text\)\}/)
  assert.match(source, /readOnly=\{listeningToAudio\}/)
  assert.match(source, /onListeningChange=\{setListeningToAudio\}/)
  assert.match(source, /key=\{`audio-\$\{audioVersion\}`\}/)
  assert.match(source, /setAudioVersion\(\(current\) => current \+ 1\)/)
  assert.match(source, /disabled=\{listeningToAudio\}/)
  assert.match(source, /maxLength=\{MAX_CHAT_INPUT_LENGTH\}/)
})
