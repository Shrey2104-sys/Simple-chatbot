import { useCallback, useEffect, useRef, useState } from 'react'

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  length: number
  [index: number]: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: {
    length: number
    [index: number]: SpeechRecognitionResultLike
  }
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionInstance {
  continuous: boolean
  interimResults: boolean
  lang: string
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return win.SpeechRecognition || win.webkitSpeechRecognition || null
}

interface UseSpeechRecognitionOptions {
  onFinalTranscript: (transcript: string) => void
}

const UNSUPPORTED_NOTICE =
  'Voice input unsupported in this browser (SpeechRecognition unavailable — open in Chrome)'

export function useSpeechRecognition({
  onFinalTranscript,
}: UseSpeechRecognitionOptions) {
  const ctor = getSpeechRecognitionCtor()
  const isSupported = ctor !== null

  const [isListening, setIsListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const onFinalRef = useRef(onFinalTranscript)
  onFinalRef.current = onFinalTranscript

  const showNotice = useCallback((message: string) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }
    setVoiceNotice(message)
    noticeTimerRef.current = window.setTimeout(() => {
      setVoiceNotice(null)
      noticeTimerRef.current = null
    }, 6000)
  }, [])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignore stop errors if already ended
      }
    }
  }, [])

  const startListening = useCallback(async () => {
    const Recognition = getSpeechRecognitionCtor()
    if (!Recognition) {
      console.error('SpeechRecognition unsupported in this browser')
      showNotice(UNSUPPORTED_NOTICE)
      return
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort()
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null
    }

    // Explicitly prompt mobile Chrome/Safari for microphone access before starting SpeechRecognition
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((track) => track.stop())
      } catch (err) {
        console.error('getUserMedia mic error:', err)
        const errName = err instanceof Error ? err.name : 'UnknownError'
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          showNotice(
            `[${errName}] Tap the lock icon in Chrome's address bar and set Microphone to Allow`
          )
        } else if (
          errName === 'NotFoundError' ||
          errName === 'DevicesNotFoundError'
        ) {
          showNotice(`[${errName}] No microphone detected on this device`)
        } else {
          showNotice(
            `[${errName}] Microphone unavailable (${err instanceof Error ? err.message : 'check site permissions'})`
          )
        }
        setIsListening(false)
        return
      }
    }

    const recognition = new Recognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-IN'

    let finalBuffer = ''

    recognition.onstart = () => {
      setVoiceNotice(null)
      setInterimTranscript('')
      setIsListening(true)
    }

    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]
        const text = result[0]?.transcript ?? ''
        if (result.isFinal) {
          finalBuffer += text
        } else {
          interim += text
        }
      }
      setInterimTranscript((finalBuffer + interim).trim())
    }

    recognition.onerror = (event) => {
      console.error('SpeechRecognition error:', event.error)
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showNotice(
          `[${event.error}] Tap the lock icon in Chrome's address bar and set Microphone to Allow`
        )
      } else if (event.error === 'audio-capture') {
        showNotice(
          `[${event.error}] No microphone audio captured — check device mic`
        )
      } else if (event.error === 'no-speech') {
        showNotice(
          `[${event.error}] No speech detected — tap mic and speak right away`
        )
      } else if (event.error !== 'aborted') {
        showNotice(`[${event.error}] Voice recognition failed — try again`)
      }
      setIsListening(false)
      setInterimTranscript('')
    }

    recognition.onend = () => {
      setIsListening(false)
      const spoken = finalBuffer.trim()
      setInterimTranscript('')
      recognitionRef.current = null
      if (spoken) {
        onFinalRef.current(spoken)
      }
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch (startErr) {
      console.error('SpeechRecognition.start() error:', startErr)
      const startErrName =
        startErr instanceof Error ? startErr.name : 'StartError'
      setIsListening(false)
      recognitionRef.current = null
      showNotice(
        `[${startErrName}] Could not start voice input — tap mic again`
      )
    }
  }, [showNotice])

  const toggleListening = useCallback(() => {
    if (!isSupported) {
      showNotice(UNSUPPORTED_NOTICE)
      return
    }
    if (isListening) {
      stopListening()
    } else {
      void startListening()
    }
  }, [isListening, isSupported, showNotice, startListening, stopListening])

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort()
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }, [])

  return {
    isSupported,
    isListening,
    interimTranscript,
    voiceNotice,
    showNotice,
    startListening,
    stopListening,
    toggleListening,
  }
}
