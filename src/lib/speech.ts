let cachedVoice: SpeechSynthesisVoice | null = null
let voicesBound = false

function koreanVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  cachedVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith('ko')) ?? null
  return cachedVoice
}

export function hasKoreanVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  return window.speechSynthesis.getVoices().some((voice) => voice.lang.toLowerCase().startsWith('ko'))
}

/** Voices load asynchronously in Chrome; call back when the list changes. */
export function watchVoices(callback: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return () => {}
  const synth = window.speechSynthesis
  synth.addEventListener('voiceschanged', callback)
  return () => synth.removeEventListener('voiceschanged', callback)
}

export function koreanVoiceAvailable(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  if (!voicesBound) {
    voicesBound = true
    window.speechSynthesis.addEventListener('voiceschanged', () => koreanVoice())
  }
  return Boolean(cachedVoice ?? koreanVoice())
}

const koreanListeners = new Set<(speaking: boolean) => void>()

function notifyKorean(speaking: boolean): void {
  koreanListeners.forEach((listener) => listener(speaking))
}

/** Notifies whether a Korean word is sounding right now, so the mascot can mouth it. */
export function onKoreanSpeaking(listener: (speaking: boolean) => void): () => void {
  koreanListeners.add(listener)
  return () => {
    koreanListeners.delete(listener)
  }
}

export function speak(text: string, rate = 0.88): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const synth = window.speechSynthesis
  synth.cancel()
  notifyKorean(false)
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ko-KR'
  utterance.rate = rate
  const voice = cachedVoice ?? koreanVoice()
  if (voice) utterance.voice = voice
  utterance.onstart = () => notifyKorean(true)
  utterance.onend = () => notifyKorean(false)
  utterance.onerror = () => notifyKorean(false)
  synth.speak(utterance)
}
