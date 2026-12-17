/**
 * services/voice/voiceAssistant.js
 *
 * Browser-based Voice Assistant using Web Speech API (window.speechSynthesis).
 * Provides hands-free audio instructions during guided physiotherapy sessions.
 */

const MALE_VOICE_PATTERNS = [
  /microsoft david/i,
  /microsoft mark/i,
  /microsoft george/i,
  /microsoft ryan/i,
  /microsoft guy/i,
  /microsoft christopher/i,
  /google uk english male/i,
  /\bdaniel\b/i,
  /\balex\b/i,
  /\bmale\b/i,
];

function pickMaleVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const english = voices.filter((v) => /^en/i.test(v.lang));
  const pool = english.length ? english : voices;
  for (const pat of MALE_VOICE_PATTERNS) {
    const found = pool.find((v) => pat.test(v.name));
    if (found) return found;
  }
  return pool.find((v) => !/female|zira|hazel|susan|samantha|victoria|karen|moira|aria|jenny/i.test(v.name)) || pool[0];
}

export function isVoiceSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakInstruction(text, { enabled = true, rate = 0.98, pitch = 0.9, interrupt = true } = {}) {
  if (!enabled || !isVoiceSupported() || !text) return;
  try {
    if (interrupt) {
      window.speechSynthesis.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const maleVoice = pickMaleVoice();
    if (maleVoice) {
      utterance.voice = maleVoice;
    }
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
