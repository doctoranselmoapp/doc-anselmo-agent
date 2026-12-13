'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, Send } from 'lucide-react'
import {
  audioPrompt,
  mergeTranscript,
  requestMicrophonePermission,
  speechErrorMessage,
  speechRecognitionConstructor,
  type SpeechRecognitionLike,
} from '@/lib/audio-input'

type AudioInputProps = {
  value: string
  disabled: boolean
  onChange(value: string): void
  onSend(value: string): void
  onListeningChange?(listening: boolean): void
}

export function AudioInput({ value, disabled, onChange, onSend, onListeningChange }: AudioInputProps) {
  const [supported, setSupported] = useState<boolean | null>(null)
  const [listening, setListening] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')
  const recognition = useRef<SpeechRecognitionLike | null>(null)
  const baseText = useRef('')
  const spokenText = useRef('')
  const sendAfterStop = useRef(false)
  const permissionRequest = useRef(0)
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const onSendRef = useRef(onSend)
  const onListeningChangeRef = useRef(onListeningChange)

  onChangeRef.current = onChange
  onSendRef.current = onSend
  onListeningChangeRef.current = onListeningChange
  valueRef.current = value

  function setListeningState(next: boolean) {
    setListening(next)
    onListeningChangeRef.current?.(next)
  }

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
    sendAfterStop.current = false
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
    setListeningState(true)
    setError('')
    try {
      await requestMicrophonePermission(navigator.mediaDevices)
    } catch {
      if (permissionRequest.current !== requestId) return
      setRequesting(false)
      setListeningState(false)
      setError(speechErrorMessage('not-allowed'))
      return
    }
    if (permissionRequest.current !== requestId) return
    setRequesting(false)

    const next = new Recognition()
    baseText.current = valueRef.current
    spokenText.current = ''
    sendAfterStop.current = false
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
      recognition.current = null
      sendAfterStop.current = false
      next.onresult = null
      next.onerror = null
      next.onend = null
      setStopping(false)
      setError(speechErrorMessage(event.error))
      setListeningState(false)
    }
    next.onend = () => {
      if (recognition.current !== next) return
      recognition.current = null
      setStopping(false)
      setListeningState(false)
      if (!sendAfterStop.current) return
      sendAfterStop.current = false
      const text = mergeTranscript(baseText.current, spokenText.current)
      onChangeRef.current(text)
      if (text) onSendRef.current(text)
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
    if (stopping) return
    if (!listening) {
      void startListening()
      return
    }
    sendAfterStop.current = true
    setStopping(true)
    try {
      recognition.current?.stop()
    } catch {
      sendAfterStop.current = false
      setError(speechErrorMessage('stop-failed'))
      cancelRecognition()
    }
  }

  const prompt = audioPrompt(listening)
  const unavailable = supported === false

  return (
    <div className="audio-input">
      <button
        type="button"
        className={`btn compact audio-button${listening ? ' recording' : ''}`}
        aria-label={prompt}
        aria-pressed={listening}
        disabled={disabled || unavailable || stopping || requesting}
        onClick={handleClick}
        title={unavailable ? 'El dictado por voz no está disponible en este navegador.' : undefined}
      >
        {listening ? <Send aria-hidden="true" /> : <Mic aria-hidden="true" />}
        <span>{prompt}</span>
      </button>
      <p className="muted">
        Según el navegador, el audio puede ser procesado por su servicio de reconocimiento de voz.
      </p>
      {unavailable && <p className="muted">El dictado por voz no está disponible en este navegador.</p>}
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
