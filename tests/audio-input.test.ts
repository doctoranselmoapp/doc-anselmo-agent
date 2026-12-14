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

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('audioPrompt usa textos en mayúscula inicial y un estado claro mientras escucha', () => {
  assert.equal(audioPrompt('idle'), 'Hablarle a Dr Anselmo')
  assert.equal(audioPrompt('listening'), 'Escuchando… tocá para terminar')
  assert.equal(audioPrompt('requesting'), 'Pidiendo permiso del micrófono…')
  assert.equal(audioPrompt('unsupported'), 'Tu navegador no permite dictar por voz')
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

test('speechErrorMessage da un mensaje específico para cada error', () => {
  const permission =
    'No pudimos usar el micrófono porque el permiso está bloqueado. Habilitalo en el navegador y probá de nuevo, o escribí tu pregunta.'
  assert.equal(speechErrorMessage('not-allowed'), permission)
  assert.equal(speechErrorMessage('service-not-allowed'), permission)
  assert.equal(speechErrorMessage('no-speech'), 'No te escuché, probá de nuevo hablando un poco más cerca.')
  assert.match(speechErrorMessage('audio-capture'), /micrófono/)
  assert.match(speechErrorMessage('network'), /conexión/)
  assert.equal(speechErrorMessage('aborted'), '')
  const generic = speechErrorMessage('something-else')
  assert.ok(generic.length > 0)
  assert.doesNotMatch(generic, /conexión/)
  const messages = ['not-allowed', 'no-speech', 'audio-capture', 'network', 'other'].map(speechErrorMessage)
  assert.equal(new Set(messages).size, messages.length)
})

test('AudioInput muestra el botón de micrófono con el texto inicial', () => {
  const html = renderToStaticMarkup(
    createElement(AudioInput, {
      value: '',
      disabled: false,
      onChange: () => undefined,
    }),
  )
  assert.match(html, /aria-label="Hablarle a Dr Anselmo"/)
  assert.match(html, />Hablarle a Dr Anselmo</)
  assert.match(html, /role="status"/)
  assert.match(html, /el audio puede ser procesado por su servicio de reconocimiento de voz/i)
  assert.doesNotMatch(html, /apretar para/i)
})

test('el dictado termina sin enviar: no hay envío automático al detener', () => {
  const source = read('../components/audio-input.tsx')
  assert.doesNotMatch(source, /onSend|sendAfterStop/)
  assert.match(source, /recognition\.current\?\.stop\(\)/)
  assert.match(source, /next\.onend = \(\) => \{[\s\S]*?onChangeRef\.current\(mergeTranscript\(baseText\.current, spokenText\.current\)\)[\s\S]*?setListeningState\(false\)/)
  const chat = read('../components/consulta-chat.tsx')
  assert.doesNotMatch(chat, /onSend=/)
})

test('mientras se pide el permiso no se marca como escuchando', () => {
  const source = read('../components/audio-input.tsx')
  assert.match(source, /setRequesting\(true\)\s*setError\(''\)\s*try \{\s*await requestMicrophonePermission/)
  assert.match(source, /state === 'requesting' \? ' requesting' : ''/)
  assert.match(source, /const showListening = state === 'listening' \|\| state === 'stopping'/)
})

test('el chat conecta la transcripción con el cuadro de texto y bloquea el envío mientras escucha', () => {
  const source = read('../components/consulta-chat.tsx')
  assert.match(source, /<AudioInput/)
  assert.match(source, /onChange=\{escribir\}/)
  assert.match(source, /readOnly=\{listeningToAudio\}/)
  assert.match(source, /onListeningChange=\{setListeningToAudio\}/)
  assert.match(source, /key=\{`audio-\$\{audioVersion\}`\}/)
  assert.match(source, /setAudioVersion\(\(current\) => current \+ 1\)/)
  assert.match(source, /disabled=\{busy \|\| listeningToAudio \|\| !draft\.trim\(\)\}/)
  assert.match(source, /maxLength=\{MAX_CHAT_INPUT_LENGTH\}/)
})

test('la política de permisos permite el micrófono solo en el propio sitio', () => {
  const config = read('../next.config.mjs')
  assert.match(config, /Permissions-Policy', value: 'camera=\(\), microphone=\(self\), geolocation=\(self\)'/)
})
