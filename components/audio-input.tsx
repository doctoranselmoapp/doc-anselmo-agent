'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import {
  audioPrompt,
  mergeTranscript,
  requestMicrophonePermission,
  speechErrorMessage,
  speechRecognitionConstructor,
  type AudioState,
  type SpeechRecognitionLike,
} from '@/lib/audio-input'

type AudioInputProps = {
  value: string
  disabled: boolean
  onChange(value: string): void
  onListeningChange?(listening: boolean): void
}

export function AudioInput({ value, disabled, onChange, onListeningChange }: AudioInputProps) {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [listening, setListening] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')
  const recognition = useRef<SpeechRecognitionLike | null>(null)
  const baseText = useRef('')
  const spokenText = useRef('')
  const permissionRequest = useRef(0)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const onListeningChangeRef = useRef(onListeningChange)

  onChangeRef.current = onChange
  onListeningChangeRef.current = onListeningChange
  valueRef.current = value

  function setListeningState(next: boolean) {
    setListening(next)
    onListeningChangeRef.current?.(next)
  }

  // Corta el dictado y descarta lo que falte transcribir. No toca el texto que ya está en el cuadro.
  function cancelRecognition(notify = true) {
    const current = recognition.current
    if (!current) {
      if (notify) {
        setStopping(false)
        setListeningState(false)
      }
      return
    }
    recognition.current = null
    current.onresult = null
    current.onerror = null
    current.onend = null
    try {
      current.abort()
    } catch {
      // The browser may report an already-ended recognition session.
    }
    if (notify) {
      setStopping(false)
      setListeningState(false)
    }
  }

  useEffect(() => {
    setSupported(Boolean(speechRecognitionConstructor(window)))
    return () => {
      permissionRequest.current += 1
      cancelRecognition(false)
    }
  }, [])

  useEffect(() => {
    if (disabled) {
      permissionRequest.current += 1
      setRequesting(false)
      cancelRecognition()
    }
  }, [disabled])

  async function startListening() {
    const Recognition = speechRecognitionConstructor(window)
    if (!Recognition) {
      setSupported(false)
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(speechErrorMessage('not-allowed'))
      return
    }

    const requestId = ++permissionRequest.current
    setRequesting(true)
    setError('')
    try {
      await requestMicrophonePermission(navigator.mediaDevices)
    } catch {
      if (permissionRequest.current !== requestId) return
      setRequesting(false)
      setError(speechErrorMessage('not-allowed'))
      return
    }
    if (permissionRequest.current !== requestId) return
    setRequesting(false)

    const next = new Recognition()
    baseText.current = valueRef.current
    spokenText.current = ''
    setStopping(false)
    setError('')
    next.lang = 'es-AR'
    next.continuous = true
    next.interimResults = true
    next.onresult = (event) => {
      if (recognition.current !== next) return
      const parts: string[] = []
      for (let index = 0; index < event.results.length; index += 1) {
        const transcript = event.results[index]?.[0]?.transcript
        if (transcript) parts.push(transcript)
      }
      spokenText.current = parts.join(' ')
      onChangeRef.current(mergeTranscript(baseText.current, spokenText.current))
    }
    next.onerror = (event) => {
      if (recognition.current !== next) return
      // Al terminar el dictado puede llegar un último resultado; lo conservamos y cerramos en onend.
      if (event.error === 'aborted') return
      const message = speechErrorMessage(event.error)
      if (!message) return
      recognition.current = null
      next.onresult = null
      next.onerror = null
      next.onend = null
      try {
        next.abort()
      } catch {
        // Already ended.
      }
      setStopping(false)
      setError(message)
      setListeningState(false)
    }
    // Terminar (a mano o por silencio) deja el texto en el cuadro para revisarlo y editarlo.
    // El envío queda en el botón Enviar.
    next.onend = () => {
      if (recognition.current !== next) return
      recognition.current = null
      setStopping(false)
      onChangeRef.current(mergeTranscript(baseText.current, spokenText.current))
      setListeningState(false)
    }
    recognition.current = next
    try {
      next.start()
      setListeningState(true)
    } catch {
      recognition.current = null
      setListeningState(false)
      setError(speechErrorMessage('start-failed'))
    }
  }

  function handleClick() {
    if (stopping || requesting) return
    if (!listening) {
      void startListening()
      return
    }
    setStopping(true)
    try {
      recognition.current?.stop()
    } catch {
      setError(speechErrorMessage('stop-failed'))
      cancelRecognition()
    }
  }

  const unavailable = supported === false
  const state: AudioState = unavailable
    ? 'unsupported'
    : requesting
      ? 'requesting'
      : stopping
        ? 'stopping'
        : listening
          ? 'listening'
          : 'idle'
  const prompt = audioPrompt(state)
  const showListening = state === 'listening' || state === 'stopping'

  return (
    <div className="audio-input">
      <button
        type="button"
        className={`btn compact audio-button${showListening ? ' recording' : ''}${state === 'requesting' ? ' requesting' : ''}`}
        aria-label={prompt}
        aria-pressed={listening}
        aria-busy={requesting || stopping}
        disabled={disabled || unavailable || stopping || requesting}
        onClick={handleClick}
        title={unavailable ? 'Tu navegador no permite dictar por voz.' : undefined}
      >
        {showListening ? (
          <>
            <span className="audio-dot" aria-hidden="true" />
            <Square aria-hidden="true" />
          </>
        ) : (
          <Mic aria-hidden="true" />
        )}
        <span>{prompt}</span>
      </button>
      <p className="audio-status" role="status" aria-live="polite">
        {state === 'listening'
          ? 'Te estamos escuchando. Cuando termines de hablar, tocá el botón para terminar. Después revisá el texto y tocá Enviar.'
          : state === 'requesting'
            ? 'Si el navegador te pregunta, permití el uso del micrófono.'
            : ''}
      </p>
      <p className="muted">
        Según el navegador, el audio puede ser procesado por su servicio de reconocimiento de voz.
      </p>
      {unavailable && <p className="muted">Tu navegador no permite dictar por voz. Podés escribir tu pregunta.</p>}
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
