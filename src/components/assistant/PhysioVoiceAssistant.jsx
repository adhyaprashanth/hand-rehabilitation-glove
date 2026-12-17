/**
 * components/assistant/PhysioVoiceAssistant.jsx
 *
 * Inline Dexter AI Voice & Text Assistant:
 * - Siri/Gemini-style glowing orb for hands-free Voice mode:
 *   - Uses mic permission warmup + continuous SpeechRecognition so listening
 *     does not cut off prematurely after 1 second.
 *   - Replies with spoken male TTS + transcribes both what the user spoke
 *     and what Dexter is speaking.
 * - "Use Text Instead" button opens a Text Chat Popup with Continue Chat /
 *   New Chat controls; text chat replies in text only (silent).
 * - Uses VITE_GEMINI_API_KEY from .env.local (no editable API UI) with
 *   automatic free local fallback.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  MessageSquareText,
  Sparkles,
  RotateCcw,
  MessagesSquare,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  askPhysioAssistant,
  askPhysioAssistantAudio,
  getSavedGeminiKey,
} from '../../services/aiAssistant/physioAssistant';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const QUICK_PROMPTS = [
  'How do I do this exercise?',
  'Why isn’t my rep counting?',
  'How do I connect ESP32?',
  'What if my hand feels stiff?',
];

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
  /\baaron\b/i,
  /\barthur\b/i,
  /\bmale\b/i,
];

function pickMaleVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) => /^en/i.test(v.lang));
  const pool = englishVoices.length ? englishVoices : voices;

  for (const pattern of MALE_VOICE_PATTERNS) {
    const match = pool.find((v) => pattern.test(v.name));
    if (match) return match;
  }

  return (
    pool.find(
      (v) =>
        !/female|zira|hazel|susan|samantha|victoria|karen|moira|aria|jenny/i.test(
          v.name,
        ),
    ) || pool[0]
  );
}

/**
 * Siri / Gemini-style colorful animated orb bubble.
 */
function VoiceOrbBubble({ isListening, isSpeaking, isLoading, isLight, onTap }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ isListening, isSpeaking, isLoading, isLight });

  useEffect(() => {
    stateRef.current = { isListening, isSpeaking, isLoading, isLight };
  }, [isListening, isSpeaking, isLoading, isLight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    const size = 116;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const blobs = [
      { speed: 1.0, phase: 0.0, c1: '#22d3ee', c2: '#3b82f6' },
      { speed: -1.3, phase: 2.1, c1: '#a855f7', c2: '#ec4899' },
      { speed: 1.6, phase: 4.2, c1: '#38bdf8', c2: '#34d399' },
      { speed: -0.9, phase: 1.1, c1: '#6366f1', c2: '#f472b6' },
    ];

    const render = () => {
      const {
        isListening: listening,
        isSpeaking: speaking,
        isLoading: loading,
        isLight: light,
      } = stateRef.current;
      const cx = size / 2;
      const cy = size / 2;
      const radius = size * 0.43;

      const energy = listening ? 1.38 : speaking ? 1.22 : loading ? 0.9 : 0.45;
      t += listening || speaking ? 0.05 : loading ? 0.036 : 0.018;

      ctx.clearRect(0, 0, size, size);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const baseGrad = ctx.createRadialGradient(cx - 12, cy - 14, 6, cx, cy, radius);
      baseGrad.addColorStop(0, light ? '#1e3a8a' : '#0f172a');
      baseGrad.addColorStop(1, light ? '#0f172a' : '#050814');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, size, size);

      ctx.globalCompositeOperation = 'screen';
      blobs.forEach((b, idx) => {
        const angle = t * b.speed + b.phase;
        const orbit =
          radius * (0.28 + 0.18 * Math.sin(t * 1.4 + idx)) * Math.min(1.25, energy);
        const bx = cx + Math.cos(angle) * orbit;
        const by = cy + Math.sin(angle * 1.15) * orbit;
        const br = radius * (0.78 + 0.16 * Math.sin(t * 2.1 + idx) * energy);

        const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
        g.addColorStop(0, b.c1);
        g.addColorStop(0.55, b.c2);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = listening || speaking ? 0.85 : 0.68;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = listening || speaking ? 0.68 : 0.35;
      ctx.beginPath();
      for (let x = cx - radius; x <= cx + radius; x += 2) {
        const norm = (x - (cx - radius)) / (radius * 2);
        const env = Math.sin(norm * Math.PI);
        const waveY =
          cy +
          Math.sin(norm * 5.2 + t * 2.4) * (9 * energy) * env +
          Math.cos(norm * 3.1 - t * 1.7) * (5 * energy) * env;
        if (x === cx - radius) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      const lineGrad = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
      lineGrad.addColorStop(0, '#22d3ee');
      lineGrad.addColorStop(0.5, '#e879f9');
      lineGrad.addColorStop(1, '#60a5fa');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.28;
      const gloss = ctx.createRadialGradient(
        cx - 14,
        cy - 18,
        2,
        cx - 10,
        cy - 12,
        radius * 0.75,
      );
      gloss.addColorStop(0, '#ffffff');
      gloss.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, size, size);

      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = listening
        ? 'rgba(244, 63, 94, 0.85)'
        : speaking
          ? 'rgba(34, 211, 238, 0.85)'
          : 'rgba(139, 92, 246, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const statusText = isListening
    ? 'Listening… Speak now (tap to send)'
    : isSpeaking
      ? 'Dexter is speaking…'
      : isLoading
        ? 'Dexter is thinking…'
        : 'Tap bubble to speak';

  return (
    <div className="flex flex-col items-center justify-center gap-2 py-1">
      <button
        type="button"
        onClick={onTap}
        aria-label={isListening ? 'Stop listening and send' : 'Tap Dexter orb to speak'}
        className={`relative rounded-full p-1 transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
          isListening
            ? 'shadow-[0_0_36px_rgba(244,63,94,0.48)]'
            : isSpeaking
              ? 'shadow-[0_0_36px_rgba(34,211,238,0.44)]'
              : 'shadow-[0_0_28px_rgba(99,102,241,0.34)]'
        }`}
      >
        <canvas ref={canvasRef} className="w-[116px] h-[116px] block rounded-full" />
      </button>
      <span
        className={`text-[11px] font-mono tracking-wider uppercase px-3 py-0.5 rounded-full border ${
          isListening
            ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
            : isSpeaking
              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-400'
              : isLoading
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                : isLight
                  ? 'border-slate-200 bg-slate-100 text-slate-600'
                  : 'border-white/10 bg-[#0b0e14] text-slate-300'
        }`}
      >
        {statusText}
      </span>
    </div>
  );
}

const INITIAL_WELCOME = (hasKey) => ({
  id: 'welcome',
  role: 'assistant',
  source: hasKey ? 'gemini' : 'local',
  text: 'Hi! I’m Dexter, your physiotherapy guide. Tap the bubble to speak or click "Use Text Instead" to chat by text.',
});

export default function PhysioVoiceAssistant({
  guidedPhysio,
  fingers,
  isSerialConnected = false,
  isLight = false,
}) {
  const hasGeminiKey = Boolean(getSavedGeminiKey());

  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [micError, setMicError] = useState('');

  // Live Voice Mode Transcripts (both user speech and Dexter speech)
  const [spokenUserText, setSpokenUserText] = useState('');
  const [spokenInterimText, setSpokenInterimText] = useState('');
  const [spokenDexterText, setSpokenDexterText] = useState(
    'Tap the glowing bubble and speak your question—I’ll transcribe both of us and answer aloud.',
  );

  // Text Chat Popup State
  const [textModalOpen, setTextModalOpen] = useState(false);
  const [chatChoicePending, setChatChoicePending] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState(() => [INITIAL_WELCOME(hasGeminiKey)]);

  const recognitionRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioCtxRef = useRef(null);
  const vadIntervalRef = useRef(null);
  const lastSpeechAtRef = useRef(0);
  const finalizeVoiceRef = useRef(null);
  const shouldKeepListeningRef = useRef(false);
  const recorderFallbackActiveRef = useRef(false);
  const accumulatedFinalRef = useRef('');
  const lastInterimRef = useRef('');
  const silenceTimerRef = useRef(null);
  const messagesRef = useRef(messages);
  const scrollRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const speechRecSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const buildContext = useCallback(() => {
    const activeEx = guidedPhysio?.activeExercise || {};
    const targetCfg = guidedPhysio?.activeTargetConfig || {};
    return {
      exerciseLabel: targetCfg.label || activeEx.label || 'Hand Flexion (All Fingers)',
      exerciseDescription: targetCfg.description || '',
      targetAngle: activeEx.targetAngle ?? 70,
      requiredReps: activeEx.requiredReps ?? 5,
      holdSeconds: activeEx.holdSeconds ?? 3,
      completedReps: guidedPhysio?.completedReps ?? 0,
      guidedActive: Boolean(guidedPhysio?.guidedActive),
      phase: guidedPhysio?.phase || 'READY',
      isSerialConnected,
      fingers,
    };
  }, [guidedPhysio, isSerialConnected, fingers]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, textModalOpen, chatChoicePending]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopMediaHardware = useCallback((discardChunks = false) => {
    if (discardChunks) {
      audioChunksRef.current = [];
    }
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    try {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close();
      }
    } catch {
      // ignore
    }
    audioCtxRef.current = null;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      shouldKeepListeningRef.current = false;
      clearSilenceTimer();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      stopMediaHardware(true);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearSilenceTimer, stopMediaHardware]);

  const speakReply = useCallback(
    (text) => {
      if (!voiceReplyEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const maleVoice = pickMaleVoice();
        if (maleVoice) {
          utterance.voice = maleVoice;
        }
        utterance.rate = 0.98;
        utterance.pitch = 0.9;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [voiceReplyEnabled],
  );

  // mode: 'voice' -> speaks reply + updates voice transcripts
  // mode: 'text'  -> silent text reply inside chat popup
  const submitQuery = useCallback(
    async (rawText, mode = 'text') => {
      const text = (rawText || '').trim();
      if (!text || isLoading) return;

      if (mode === 'text') {
        setTextInput('');
        stopSpeaking();
      } else {
        setSpokenUserText(text);
        setSpokenInterimText('');
      }

      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
      };

      const prevHistory = messagesRef.current;
      const nextHistory = [...prevHistory, userMsg];
      setMessages(nextHistory);
      setIsLoading(true);

      const { reply, source } = await askPhysioAssistant({
        message: text,
        history: prevHistory,
        context: buildContext(),
      });

      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        source,
        text: reply,
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsLoading(false);

      if (mode === 'voice') {
        setSpokenDexterText(reply);
        speakReply(reply);
      }
    },
    [isLoading, buildContext, speakReply, stopSpeaking],
  );

  const submitAudioCapture = useCallback(
    async (blob) => {
      if (!blob || blob.size < 400) {
        setMicError('No audio captured. Hold/speak closer to your microphone or click "Use Text Instead".');
        return;
      }
      setIsLoading(true);
      setSpokenInterimText('');
      setSpokenUserText('Processing voice recording…');

      try {
        const audioBase64 = await blobToBase64(blob);
        const mimeType = (blob.type || 'audio/webm').split(';')[0];
        const { transcript, reply, source } = await askPhysioAssistantAudio({
          audioBase64,
          mimeType,
          history: messagesRef.current,
          context: buildContext(),
        });

        const cleanUserText = transcript || '(Spoken audio question)';
        setSpokenUserText(cleanUserText);
        setSpokenDexterText(reply);

        setMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: 'user', text: cleanUserText },
          { id: `a-${Date.now() + 1}`, role: 'assistant', source, text: reply },
        ]);
        speakReply(reply);
      } catch {
        setMicError('Could not process voice audio. Try speaking again or click "Use Text Instead".');
      } finally {
        setIsLoading(false);
      }
    },
    [buildContext, speakReply],
  );

  const finalizeVoiceCapture = useCallback(() => {
    shouldKeepListeningRef.current = false;
    clearSilenceTimer();
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current);
      vadIntervalRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);

    const spoken = `${accumulatedFinalRef.current} ${lastInterimRef.current}`.trim();
    accumulatedFinalRef.current = '';
    lastInterimRef.current = '';
    setSpokenInterimText('');

    if (spoken) {
      stopMediaHardware(true);
      submitQuery(spoken, 'voice');
      return;
    }

    // No Web Speech transcript -> finalize MediaRecorder audio and send to Gemini Audio API
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.onstop = () => {
        const chunks = audioChunksRef.current.slice();
        audioChunksRef.current = [];
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        submitAudioCapture(blob);
      };
      try {
        rec.stop();
      } catch {
        stopMediaHardware(true);
      }
    } else {
      stopMediaHardware(true);
      setMicError('No speech detected. Speak clearly and tap "Stop & Send", or click "Use Text Instead".');
    }
  }, [clearSilenceTimer, stopMediaHardware, submitQuery, submitAudioCapture]);

  useEffect(() => {
    finalizeVoiceRef.current = finalizeVoiceCapture;
  }, [finalizeVoiceCapture]);

  const startRecognitionSession = useCallback(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return null;

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          accumulatedFinalRef.current += `${piece} `;
        } else {
          interim += piece;
        }
      }
      lastInterimRef.current = interim.trim();
      const combined = `${accumulatedFinalRef.current}${lastInterimRef.current}`.trim();
      if (combined) {
        lastSpeechAtRef.current = Date.now();
        setSpokenInterimText(combined);
        clearSilenceTimer();
        silenceTimerRef.current = setTimeout(() => {
          if (shouldKeepListeningRef.current) {
            finalizeVoiceRef.current?.();
          }
        }, 3500);
      }
    };

    rec.onerror = (event) => {
      const errCode = event?.error || '';
      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
        shouldKeepListeningRef.current = false;
        clearSilenceTimer();
        stopMediaHardware(true);
        setIsListening(false);
        setMicError('Microphone permission denied. Allow mic access in your browser or use "Use Text Instead".');
      } else if (errCode === 'audio-capture') {
        shouldKeepListeningRef.current = false;
        clearSilenceTimer();
        stopMediaHardware(true);
        setIsListening(false);
        setMicError('No working microphone found. Check your input device or use "Use Text Instead".');
      } else {
        // 'network' / 'no-speech' / 'aborted': keep MediaRecorder listening silently until user taps Stop & Send
        recorderFallbackActiveRef.current = true;
      }
    };

    rec.onend = () => {
      // Do NOT drop listening state; if user already spoke via SpeechRec, finalize cleanly;
      // otherwise MediaRecorder stays open until user taps Stop & Send.
      if (shouldKeepListeningRef.current) {
        const spokenSoFar = `${accumulatedFinalRef.current} ${lastInterimRef.current}`.trim();
        if (spokenSoFar) {
          finalizeVoiceCapture();
        } else {
          recorderFallbackActiveRef.current = true;
        }
      }
    };

    return rec;
  }, [clearSilenceTimer, finalizeVoiceCapture, stopMediaHardware]);

  const toggleListening = async () => {
    if (isListening || shouldKeepListeningRef.current) {
      finalizeVoiceCapture();
      return;
    }

    stopSpeaking();
    setMicError('');
    accumulatedFinalRef.current = '';
    lastInterimRef.current = '';
    audioChunksRef.current = [];
    setSpokenInterimText('');
    recorderFallbackActiveRef.current = false;

    let stream = null;
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
      } catch {
        setMicError('Microphone access is blocked or unavailable. Enable mic permission or use "Use Text Instead".');
        return;
      }
    } else if (!speechRecSupported) {
      setMicError('Microphone recording is unavailable in this browser. Click "Use Text Instead" to type.');
      return;
    }

    shouldKeepListeningRef.current = true;
    setIsListening(true);
    lastSpeechAtRef.current = Date.now();

    // Start MediaRecorder so voice capture stays alive even if browser SpeechRecognition drops
    if (stream && typeof MediaRecorder !== 'undefined') {
      try {
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.start(250);
        mediaRecorderRef.current = recorder;
      } catch {
        mediaRecorderRef.current = null;
      }
    }

    // Monitor microphone energy and auto-process after 3.5 seconds of silence
    let analyser = null;
    let timeData = null;
    if (stream && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        timeData = new Uint8Array(analyser.fftSize);
        audioCtxRef.current = ctx;
      } catch {
        analyser = null;
      }
    }

    vadIntervalRef.current = setInterval(() => {
      if (!shouldKeepListeningRef.current) return;
      if (analyser && timeData) {
        analyser.getByteTimeDomainData(timeData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i += 1) {
          const norm = (timeData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        if (rms > 0.022) {
          lastSpeechAtRef.current = Date.now();
        }
      }
      if (Date.now() - lastSpeechAtRef.current >= 3500) {
        finalizeVoiceRef.current?.();
      }
    }, 200);

    // Also start browser SpeechRecognition for live word-by-word interim captions
    if (speechRecSupported) {
      const rec = startRecognitionSession();
      recognitionRef.current = rec;
      try {
        rec?.start();
      } catch {
        recorderFallbackActiveRef.current = true;
      }
    }
  };

  const openTextPopup = () => {
    if (isListening || shouldKeepListeningRef.current) {
      shouldKeepListeningRef.current = false;
      clearSilenceTimer();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      stopMediaHardware(true);
      setIsListening(false);
    }
    stopSpeaking();
    // Show Continue Chat vs New Chat prompt whenever there is existing conversation
    setChatChoicePending(messages.length > 1);
    setTextModalOpen(true);
  };

  const handleStartNewChat = () => {
    stopSpeaking();
    setMessages([INITIAL_WELCOME(hasGeminiKey)]);
    setSpokenUserText('');
    setSpokenInterimText('');
    setChatChoicePending(false);
  };

  const handleContinueChat = () => {
    setChatChoicePending(false);
  };

  const cardSurface = isLight
    ? 'bg-white/95 border-slate-200 text-slate-900 shadow-lg shadow-slate-200/60'
    : 'bg-[#12161f]/95 border-[#252d3d] text-[#f1f5f9] shadow-xl shadow-black/40';
  const subSurface = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-700'
    : 'bg-[#0b0e14] border-[#1f2634] text-[#cbd5e1]';
  const mutedText = isLight ? 'text-slate-500' : 'text-[#94a3b8]';

  const currentExerciseLabel =
    guidedPhysio?.activeTargetConfig?.label ||
    guidedPhysio?.activeExercise?.label ||
    'Hand Flexion (All Fingers)';

  return (
    <section id="dexter-assistant" className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-2">
      <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
        {/* Top Bar (No Editable API Key UI) */}
        <div
          className={`px-4 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
            isLight ? 'border-slate-200 bg-slate-50/80' : 'border-[#1f2634] bg-[#161b26]/90'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-violet-500/20 border border-blue-500/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold whitespace-nowrap">Dexter</h3>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border whitespace-nowrap ${
                    hasGeminiKey
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                      : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
                  }`}
                >
                  {hasGeminiKey ? 'Gemini AI' : 'Free Local'}
                </span>
              </div>
              <p className={`text-[11px] truncate ${mutedText}`}>
                Voice Guide · Active: {currentExerciseLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isSpeaking) stopSpeaking();
                setVoiceReplyEnabled((v) => !v);
              }}
              title={voiceReplyEnabled ? 'Mute Dexter voice' : 'Unmute Dexter voice'}
              className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-colors ${
                isLight
                  ? 'border-slate-200 hover:bg-slate-100 text-slate-700'
                  : 'border-[#252d3d] hover:bg-white/5 text-slate-300'
              }`}
            >
              {voiceReplyEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{voiceReplyEnabled ? 'Voice ON' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={openTextPopup}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                isLight
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                  : 'bg-blue-600/15 border-blue-500/35 text-blue-300 hover:bg-blue-600/25'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>Use Text Instead</span>
            </button>
          </div>
        </div>

        {/* Inline Voice Orb + Live Spoken Transcripts */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col items-center gap-3">
            <VoiceOrbBubble
              isListening={isListening}
              isSpeaking={isSpeaking}
              isLoading={isLoading}
              isLight={isLight}
              onTap={toggleListening}
            />

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={toggleListening}
                disabled={isLoading}
                className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2 transition-all ${
                  isListening
                    ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                    : isLight
                      ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-600'
                      : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isListening ? 'Stop & Send' : 'Tap to Speak'}</span>
              </button>

              <button
                type="button"
                onClick={openTextPopup}
                className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
                    : 'bg-[#0b0e14] hover:bg-white/5 border-[#252d3d] text-slate-200'
                }`}
              >
                <MessageSquareText className="w-4 h-4 text-cyan-400" />
                <span>Use Text Instead</span>
              </button>
            </div>
          </div>

          {/* Mic Error / Status Notice */}
          {micError && (
            <div className="px-3.5 py-2 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{micError}</span>
            </div>
          )}

          {/* Dual Live Transcription Cards: What You Spoke + What Dexter Is Speaking */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`rounded-xl border p-3.5 ${subSurface}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-blue-400">
                  You (Voice Transcript)
                </span>
                {isListening && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                    LIVE MIC
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">
                {spokenInterimText
                  ? `“${spokenInterimText}”`
                  : spokenUserText
                    ? `“${spokenUserText}”`
                    : isListening
                      ? 'Listening… start speaking your question.'
                      : 'Tap the bubble above to speak to Dexter.'}
              </p>
            </div>

            <div className={`rounded-xl border p-3.5 ${subSurface}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  Dexter (Spoken Transcript)
                </span>
                {isSpeaking && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-400">
                    <Volume2 className="w-3 h-3 animate-pulse" />
                    SPEAKING
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">
                {isLoading ? 'Thinking of the best answer…' : spokenDexterText}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Text Chat Popup Modal ("Use Text Instead" -> Continue Chat / New Chat) */}
      <AnimatePresence>
        {textModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className={`w-full max-w-lg rounded-2xl border overflow-hidden flex flex-col ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-900 shadow-2xl'
                  : 'bg-[#12161f] border-[#252d3d] text-[#f1f5f9] shadow-2xl'
              }`}
              style={{ maxHeight: 'min(85vh, 640px)' }}
            >
              {/* Modal Header */}
              <div
                className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-[#1f2634] bg-[#161b26]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span className="text-sm font-semibold">Dexter Text Chat</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      hasGeminiKey
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                        : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
                    }`}
                  >
                    Text Only
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleStartNewChat}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                      isLight
                        ? 'border-slate-200 hover:bg-slate-200 text-slate-700'
                        : 'border-[#252d3d] hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>New Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextModalOpen(false)}
                    aria-label="Close text chat"
                    className={`p-1.5 rounded-lg transition-colors ${
                      isLight
                        ? 'hover:bg-slate-200 text-slate-600'
                        : 'hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Continue Chat vs New Chat Prompt */}
              {chatChoicePending ? (
                <div className="p-6 flex flex-col items-center text-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
                    <MessagesSquare className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h4 className="text-base font-semibold">Continue or Start a New Chat?</h4>
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      You have {messages.length - 1} earlier message{messages.length - 1 === 1 ? '' : 's'} with Dexter. Replies in text chat stay silent in text.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                    <button
                      type="button"
                      onClick={handleContinueChat}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      Continue Chat
                    </button>
                    <button
                      type="button"
                      onClick={handleStartNewChat}
                      className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                        isLight
                          ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                          : 'bg-[#0b0e14] hover:bg-white/10 border-[#252d3d] text-slate-200'
                      }`}
                    >
                      New Chat
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Scrollable Text Messages */}
                  <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[260px]"
                  >
                    {messages.map((msg) => {
                      const isUser = msg.role === 'user';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                              isUser
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : isLight
                                  ? 'bg-slate-100 text-slate-800 border border-slate-200 rounded-bl-sm'
                                  : 'bg-[#1b2230] text-slate-100 border border-[#283246] rounded-bl-sm'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })}
                    {isLoading && (
                      <div className={`text-xs italic ${mutedText}`}>Dexter is typing…</div>
                    )}
                  </div>

                  {/* Quick Prompt Chips */}
                  <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => submitQuery(prompt, 'text')}
                        disabled={isLoading}
                        className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
                          isLight
                            ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700'
                            : 'bg-[#0b0e14] border-[#252d3d] text-slate-300 hover:bg-blue-500/15 hover:border-blue-500/40 hover:text-blue-300'
                        }`}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {/* Text Input Row */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitQuery(textInput, 'text');
                    }}
                    className={`p-3 border-t flex items-center gap-2 ${
                      isLight ? 'border-slate-200 bg-slate-50' : 'border-[#1f2634] bg-[#0e121a]'
                    }`}
                  >
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Type your question for Dexter…"
                      autoFocus
                      className={`flex-1 min-w-0 px-3.5 py-2 rounded-xl border text-xs sm:text-sm outline-none ${
                        isLight
                          ? 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-400'
                          : 'bg-[#171d29] border-[#263042] text-white placeholder:text-slate-500 focus:border-blue-500/60'
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={!textInput.trim() || isLoading}
                      aria-label="Send text message"
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send</span>
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
