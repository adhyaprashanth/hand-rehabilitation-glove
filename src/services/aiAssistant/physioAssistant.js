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
    'You are Dexter, a direct physiotherapy guide for a hand rehab glove.',
    'Answer strictly in 1 to 2 short, crisp sentences (under 30 words total).',
    'Get straight to the answer with zero filler, zero greetings, and no markdown formatting.',
    'If the user reports sharp pain, numbness, or swelling, tell them to stop immediately and consult their physiotherapist.',
    '',
    'LIVE PATIENT CONTEXT:',
    `- Active Exercise: ${exerciseName}`,
    `- Exercise Goal: ${exerciseDesc}`,
    `- Target Angle: ${targetAngle}°, Hold Duration: ${holdSeconds}s, Reps: ${completedReps}/${requiredReps}`,
    `- Guided Mode State: ${mode}`,
    `- ESP32 Glove Status: ${gloveStatus}`,
    `- Current Finger Angles: ${fingerSummary}`,
  ].join('\n');
}

/**
 * Smart offline/free fallback responder using live exercise & glove context.
 */
export function generateLocalPhysioReply(userText, ctx = {}) {
  const q = (userText || '').toLowerCase();
  const exerciseName = ctx.exerciseLabel || 'Hand Flexion (All Fingers)';
  const targetAngle = ctx.targetAngle ?? 70;
  const requiredReps = ctx.requiredReps ?? 5;
  const completedReps = ctx.completedReps ?? 0;
  const holdSeconds = ctx.holdSeconds ?? 3;

  // Pain / safety
  if (/(pain|hurt|ache|sharp|numb|tingl|swell|sore|discomfort)/.test(q)) {
    return 'Stop immediately if you feel sharp pain, numbness, or swelling, and check with your physiotherapist.';
  }

  // ESP32 / connection
  if (/(esp32|connect|usb|serial|glove|disconnect|cable|port|bluetooth)/.test(q)) {
    if (ctx.isSerialConnected) {
      return `Your ESP32 glove is connected (${summarizeFingers(ctx.fingers)}). Use Calibration below if angles need adjusting.`;
    }
    return 'Plug the ESP32 in via USB, click "Connect ESP32 (USB)" in Chrome or Edge, and pick your serial port.';
  }

  // Rep counting / calibration / sensor issues
  if (/(rep|count|not working|calibrate|calibration|zero|stuck|accurate|accuracy|sensor|flex)/.test(q)) {
    return `Click "Start Guided Exercise", bend past ${Math.max(15, targetAngle - 10)}°, hold ${holdSeconds}s, and release. If angles look off, set Flat (0°) and Bent (90°) in Calibration.`;
  }

  // Ghost hand / how to use
  if (/(ghost|3d|blue hand|left hand|right hand|angle|rotate|camera)/.test(q)) {
    return 'Match your right 3D hand to the blue Ghost Hand target on the left; drag either hand to inspect angles.';
  }

  // Specific exercises
  if (/(pinch)/.test(q)) {
    return `Bring thumb and index tips together to ${targetAngle}°, hold ${holdSeconds}s, and release slowly.`;
  }
  if (/(extension|spread|open)/.test(q)) {
    return `Start curled, open fingers wide toward 0°, and hold ${holdSeconds}s without locking joints.`;
  }
  if (/(sequential|one by one|isolation|thumb|index|middle|ring|little)/.test(q)) {
    return `Keep your wrist relaxed and bend only the target finger slowly to ${targetAngle}°.`;
  }

  // How to do current exercise / instructions
  if (/(how|do i|start|guide|instruct|what should|explain|current|exercise|stiff|warm)/.test(q)) {
    return `For ${exerciseName}: bend to ${targetAngle}°, hold ${holdSeconds}s, then release slowly (${completedReps}/${requiredReps} reps done).`;
  }

  // Default helpful response with live context
  return `${exerciseName}: target ${targetAngle}°, hold ${holdSeconds}s, ${completedReps}/${requiredReps} reps done. ${ctx.isSerialConnected ? 'Glove connected.' : 'Connect ESP32 via USB to start.'}`;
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
          temperature: 0.35,
          maxOutputTokens: 110,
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
          temperature: 0.35,
          maxOutputTokens: 180,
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
