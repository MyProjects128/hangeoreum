let cachedVoice: SpeechSynthesisVoice | null = null
let voicesBound = false

function koreanVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  cachedVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith('ko')) ?? null
  return cachedVoice
}

export function koreanVoiceAvailable(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  if (!voicesBound) {
    voicesBound = true
    window.speechSynthesis.addEventListener('voiceschanged', () => koreanVoice())
  }
  return Boolean(cachedVoice ?? koreanVoice())
}

export function speak(text: string, rate = 0.88): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ko-KR'
  utterance.rate = rate
  const voice = cachedVoice ?? koreanVoice()
  if (voice) utterance.voice = voice
  synth.speak(utterance)
}
