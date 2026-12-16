/**
 * services/voice/voiceAssistant.js
 *
 * Browser-based Voice Assistant using Web Speech API (window.speechSynthesis).
 * Provides hands-free audio instructions during guided physiotherapy sessions.
 */

export function isVoiceSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakInstruction(text, { enabled = true, rate = 1.0, pitch = 1.0, interrupt = true } = {}) {
  if (!enabled || !isVoiceSupported() || !text) return;
  try {
    if (interrupt) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = 1.0;
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('Voice assistant error:', err);
  }
}

export function stopVoice() {
  if (!isVoiceSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
