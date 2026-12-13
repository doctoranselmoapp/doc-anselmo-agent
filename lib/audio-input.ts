export type AudioState = 'idle' | 'requesting' | 'listening' | 'stopping' | 'unsupported'

export function audioPrompt(state: AudioState) {
  switch (state) {
    case 'requesting':
      return 'Pidiendo permiso del micrófono…'
    case 'listening':
      return 'Escuchando… tocá para terminar'
    case 'stopping':
      return 'Terminando el dictado…'
    case 'unsupported':
      return 'Tu navegador no permite dictar por voz'
    default:
      return 'Hablarle a Dr Anselmo'
  }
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

/** Devuelve el mensaje para mostrar, o una cadena vacía si no hay que mostrar nada (por ejemplo, al cancelar). */
export function speechErrorMessage(error: string) {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'No pudimos usar el micrófono porque el permiso está bloqueado. Habilitalo en el navegador y probá de nuevo, o escribí tu pregunta.'
    case 'no-speech':
      return 'No te escuché, probá de nuevo hablando un poco más cerca.'
    case 'audio-capture':
      return 'No encontramos un micrófono. Revisá que esté conectado y habilitado, o escribí tu pregunta.'
    case 'network':
      return 'No pudimos transcribir lo que dijiste por un problema de conexión. Revisá internet y probá de nuevo.'
    case 'aborted':
      return ''
    default:
      return 'No pudimos pasar tu voz a texto. Probá de nuevo o escribí tu pregunta.'
  }
}
