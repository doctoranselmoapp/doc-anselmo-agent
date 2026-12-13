export function audioPrompt(listening: boolean) {
  return listening ? 'apretar para mandar mensaje' : 'apretar para hablarle a anselmo'
}

export const MAX_CHAT_INPUT_LENGTH = 8000

export function mergeTranscript(current: string, transcript: string, maxLength = MAX_CHAT_INPUT_LENGTH) {
  return [current.trim(), transcript.trim()].filter(Boolean).join(' ').slice(0, maxLength)
}

export type MediaDevicesLike = {
  getUserMedia(constraints: { audio: true }): Promise<{
    getTracks(): ArrayLike<{ stop(): void }>
  }>
}

export async function requestMicrophonePermission(mediaDevices: MediaDevicesLike) {
  const stream = await mediaDevices.getUserMedia({ audio: true })
  for (const track of Array.from(stream.getTracks())) track.stop()
}

export type SpeechRecognitionResultLike = {
  readonly isFinal: boolean
  readonly 0?: { readonly transcript: string }
}

export type SpeechRecognitionEventLike = {
  readonly resultIndex: number
  readonly results: ArrayLike<SpeechRecognitionResultLike>
}

export type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

export function speechRecognitionConstructor(source: object): SpeechRecognitionConstructor | null {
  const speechSource = source as {
    SpeechRecognition?: unknown
    webkitSpeechRecognition?: unknown
  }
  const candidate = speechSource.SpeechRecognition ?? speechSource.webkitSpeechRecognition
  return typeof candidate === 'function' ? (candidate as SpeechRecognitionConstructor) : null
}

export function speechErrorMessage(error: string) {
  if (error === 'not-allowed' || error === 'service-not-allowed') {
    return 'No se pudo usar el micrófono. Habilitá el permiso del navegador e intentá de nuevo.'
  }
  return 'No se pudo transcribir el audio. Revisá tu conexión e intentá de nuevo.'
}
