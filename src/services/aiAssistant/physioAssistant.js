/**
 * services/aiAssistant/physioAssistant.js
 *
 * Two-way AI Physio Assistant service for DEXTER.
 * Uses Gemini Free Tier (gemini-2.5-flash) when an API key is provided
 * (via VITE_GEMINI_API_KEY or localStorage), and automatically falls back
 * to a smart, context-aware local physiotherapy guide when offline or unconfigured.
 */

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function getSavedGeminiKey() {
  const envKey = import.meta.env?.VITE_GEMINI_API_KEY;
  return envKey && envKey.trim() ? envKey.trim() : '';
}

function summarizeFingers(fingers = {}) {
  const names = ['thumb', 'index', 'middle', 'ring', 'little'];
  return names
    .map((id) => {
      const f = fingers[id];
      const angle = f && typeof f.angle === 'number' ? Math.round(f.angle) : 0;
      return `${id}: ${angle}°`;
    })
    .join(', ');
}

function buildSystemInstruction(ctx) {
  const exerciseName = ctx.exerciseLabel || 'Hand Flexion (All Fingers)';
  const exerciseDesc = ctx.exerciseDescription || 'Curl fingers smoothly toward the palm and release.';
  const targetAngle = ctx.targetAngle ?? 70;
  const requiredReps = ctx.requiredReps ?? 5;
  const completedReps = ctx.completedReps ?? 0;
  const holdSeconds = ctx.holdSeconds ?? 3;
  const mode = ctx.guidedActive ? `ACTIVE (${ctx.phase || 'READY'})` : 'STANDBY';
  const gloveStatus = ctx.isSerialConnected ? 'Connected via USB (Live Telemetry)' : 'Not connected (Standby)';
  const fingerSummary = summarizeFingers(ctx.fingers);

  return [
    'You are Dexter, a warm, caring doctor and hand physiotherapist guiding your patient.',
    'Speak like a kind human clinician using simple, everyday words—reassuring, clear, and easy to understand.',
    'Avoid robotic phrasing and engineering jargon (no ADC, pins, firmware, or tech terms) unless the patient asks about hardware setup.',
    'Keep replies brief and natural (1 to 3 short, conversational sentences, no markdown formatting) so they feel comforting both in text and when spoken aloud.',
    'If the patient reports sharp pain, numbness, or swelling, gently advise them to stop right away, rest their hand, and check with their doctor.',
    '',
    'PATIENT SESSION CONTEXT (use naturally without sounding robotic):',
    `- Exercise: ${exerciseName} (${exerciseDesc})`,
    `- Goal: gentle bend around ${targetAngle}°, hold for ${holdSeconds} seconds, ${completedReps} of ${requiredReps} reps done`,
    `- Session state: ${mode}`,
    `- Glove status: ${gloveStatus}`,
    `- Current finger movement: ${fingerSummary}`,
  ].join('\n');
}

/**
 * Smart offline/free fallback responder using live exercise & glove context.
 */
export function generateLocalPhysioReply(userText, ctx = {}) {
  const q = (userText || '').toLowerCase();
  const exerciseName = ctx.exerciseLabel || 'Hand Flexion';

  // Pain / safety
  if (/(pain|hurt|ache|sharp|numb|tingl|swell|sore|discomfort)/.test(q)) {
    return 'Please stop right away and let your hand rest flat. A gentle stretch is okay, but sharp pain or numbness means it is best to pause and check with your doctor.';
  }

  // ESP32 / connection
  if (/(esp32|connect|usb|serial|glove|disconnect|cable|port|bluetooth)/.test(q)) {
    if (ctx.isSerialConnected) {
      return 'Your glove is already connected and following your hand nicely. If the screen hand looks slightly off, a quick Flat and Bent check in Calibration will tune it.';
    }
    return 'Simply plug your glove cable into the computer, click Connect ESP32 at the top in Chrome or Edge, and pick your USB port from the list.';
  }

  // Rep counting / calibration / sensor issues
  if (/(rep|count|not working|calibrate|calibration|zero|stuck|accurate|accuracy|sensor|flex)/.test(q)) {
    return 'To count each repetition, press Start Guided Exercise, curl smoothly until you match the blue hand, hold gently for a few seconds, and relax all the way back open.';
  }

  // Ghost hand / how to use
  if (/(ghost|3d|blue hand|left hand|right hand|angle|rotate|camera)/.test(q)) {
    return 'Think of the blue hand on the left as your movement coach—just match its gentle pace and curl with your own hand, and drag it anytime to see the bend from another side.';
  }

  // Specific exercises
  if (/(pinch)/.test(q)) {
    return 'Gently bring your thumb and index fingertips together like picking up a small coin, hold calmly for a few seconds, and let them relax open.';
  }
  if (/(extension|spread|open)/.test(q)) {
    return 'Start from a relaxed curl, then slowly open your fingers wide as if releasing something gently, holding comfortably without forcing the joints.';
  }
  if (/(sequential|one by one|isolation|thumb|index|middle|ring|little)/.test(q)) {
    return 'Rest your wrist comfortably and curl just that one finger slowly while letting the others stay soft and relaxed.';
  }

  // How to do current exercise / instructions
  if (/(how|do i|start|guide|instruct|what should|explain|current|exercise|stiff|warm)/.test(q)) {
    return `Take it slow and gentle with ${exerciseName}—if your hand feels stiff, warm it softly first, then curl smoothly to match the blue hand, pause for a calm breath, and open back down.`;
  }

  // Default helpful response with live context
  return `You're working through ${exerciseName} right now—just move at a comfortable, steady pace and relax fully between each bend. Let me know if anything feels stiff or unclear.`;
}

/**
 * Ask the assistant (uses Gemini Free Tier if configured, otherwise local fallback).
 * Returns { reply: string, source: 'gemini' | 'local', errorNote?: string }.
 */
export async function askPhysioAssistant({ message, history = [], context = {} }) {
  const apiKey = getSavedGeminiKey();
  if (!apiKey) {
    return {
      reply: generateLocalPhysioReply(message, context),
      source: 'local',
    };
  }

  const systemInstruction = buildSystemInstruction(context);
  const recentHistory = history
    .slice(-8)
    .filter((item) => item && item.text)
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.text }],
    }));

  const contents = [
    ...recentHistory,
    { role: 'user', parts: [{ text: message }] },
  ];

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 145,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 120)}`);
    }

    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();

    if (!reply) {
      throw new Error('Empty response from Gemini');
    }

    return { reply, source: 'gemini' };
  } catch (err) {
    return {
      reply: generateLocalPhysioReply(message, context),
      source: 'local',
      errorNote: err?.message || 'Switched to local guide',
    };
  }
}

/**
 * Send recorded microphone audio directly to Gemini (gemini-3.5-flash-lite)
 * so it both transcribes what the patient spoke and generates Dexter's reply.
 * Used cleanly whenever browser Web Speech API fails (e.g. 'network' error)
 * or is unsupported.
 */
export async function askPhysioAssistantAudio({
  audioBase64,
  mimeType = 'audio/webm',
  history = [],
  context = {},
}) {
  const apiKey = getSavedGeminiKey();
  if (!apiKey || !audioBase64) {
    return {
      transcript: '',
      reply: 'Could not transcribe audio offline. Please check your connection or click "Use Text Instead".',
      source: 'local',
    };
  }

  const systemInstruction = [
    buildSystemInstruction(context),
    '',
    'AUDIO INPUT INSTRUCTIONS:',
    'The user spoke via microphone audio.',
    'Return ONLY valid JSON with two string fields: {"transcript": "<exact words user spoke>", "reply": "<your concise spoken reply as Dexter>"}.',
    'If the audio is silent or unintelligible, set "transcript" to "" and give a polite short prompt asking them to repeat or use text.',
  ].join('\n');

  const recentHistory = history
    .slice(-6)
    .filter((item) => item && item.text)
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.text }],
    }));

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [
        {
          inline_data: {
            mime_type: mimeType,
            data: audioBase64,
          },
        },
        {
          text: 'Transcribe what I said in the audio and answer concisely as Dexter in JSON: {"transcript":"...","reply":"..."}',
        },
      ],
    },
  ];

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 210,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini audio ${res.status}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();

    if (rawText) {
      const parsed = JSON.parse(rawText);
      return {
        transcript: (parsed?.transcript || '').trim(),
        reply: (parsed?.reply || '').trim() || generateLocalPhysioReply('', context),
        source: 'gemini',
      };
    }
    throw new Error('Empty audio response');
  } catch {
    return {
      transcript: '',
      reply: 'I heard audio but could not transcribe it clearly. Please try speaking again or click "Use Text Instead".',
      source: 'local',
    };
  }
}
