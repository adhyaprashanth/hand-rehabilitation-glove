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
    'You are Dexter, a friendly, concise, and encouraging physiotherapy exercise assistant for a wearable IoT hand rehabilitation glove.',
    'Keep answers short (2-4 sentences or concise bullet points) so they sound natural when read aloud by Text-to-Speech.',
    'Avoid markdown tables or heavy formatting that sounds awkward when spoken.',
    'Never diagnose medical conditions. If the user reports sharp pain, numbness, or swelling, advise stopping the exercise immediately and consulting their physiotherapist.',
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
  const exerciseDesc = ctx.exerciseDescription || 'Curl your fingers smoothly toward the target angle and release slowly.';
  const targetAngle = ctx.targetAngle ?? 70;
  const requiredReps = ctx.requiredReps ?? 5;
  const completedReps = ctx.completedReps ?? 0;
  const holdSeconds = ctx.holdSeconds ?? 3;

  // Pain / safety
  if (/(pain|hurt|ache|sharp|numb|tingl|swell|sore|discomfort)/.test(q)) {
    return 'Please stop the exercise right away if you feel sharp pain, numbness, or tingling. Mild stretching is normal, but never force a joint past comfortable range—rest your hand flat and check in with your physiotherapist before continuing.';
  }

  // ESP32 / connection
  if (/(esp32|connect|usb|serial|glove|disconnect|cable|port|bluetooth)/.test(q)) {
    if (ctx.isSerialConnected) {
      return `Your ESP32 glove is already connected and streaming live angles (${summarizeFingers(ctx.fingers)}). If readings look off, try recalibrating Flat (0°) and Bent (90°) in the Calibration section below.`;
    }
    return 'To connect your ESP32 glove, plug it into your computer with a USB data cable, use Chrome or Edge, and click "Connect ESP32 (USB)" at the top. Select your USB Serial port in the popup and live finger angles will start streaming.';
  }

  // Rep counting / calibration / sensor issues
  if (/(rep|count|not working|calibrate|calibration|zero|stuck|accurate|accuracy|sensor|flex)/.test(q)) {
    return `For a rep to count in Guided Mode, press "Start Guided Exercise", bend past ${Math.max(15, targetAngle - 10)}° to reach your ${targetAngle}° target, hold steady for ${holdSeconds} seconds, and then relax your hand back down. If the 3D hand doesn't match your real hand, scroll to Calibration and set Flat (0°) and Bent (90°).`;
  }

  // Ghost hand / how to use
  if (/(ghost|3d|blue hand|left hand|right hand|angle|rotate|camera)/.test(q)) {
    return 'The translucent blue Ghost Hand on the left demonstrates the target movement prescribed for you, while the 3D hand on the right mirrors your live glove sensors. You can drag either 3D hand to inspect finger bending from any angle, or use the 3/4, Side, Front, and Top buttons.';
  }

  // Specific exercises
  if (/(pinch)/.test(q)) {
    return `For Pinch Movement, bring your thumb and index finger tips together smoothly toward ${targetAngle}°, hold for ${holdSeconds} seconds, and release slowly. Keep your middle, ring, and little fingers relaxed.`;
  }
  if (/(extension|spread|open)/.test(q)) {
    return `For extension exercises, start with your fingers gently curled, then open and straighten them as wide as comfortable toward 0° and hold for ${holdSeconds} seconds. Avoid locking your knuckles forcefully.`;
  }
  if (/(sequential|one by one|isolation|thumb|index|middle|ring|little)/.test(q)) {
    return `Keep your wrist relaxed and move only the target finger smoothly toward ${targetAngle}°, letting the other fingers rest naturally. Controlled, slow movement builds better tendon control than speed.`;
  }

  // How to do current exercise / instructions
  if (/(how|do i|start|guide|instruct|what should|explain|current|exercise|stiff|warm)/.test(q)) {
    return `You currently have "${exerciseName}" selected (${completedReps} of ${requiredReps} reps done). ${exerciseDesc} Aim for ${targetAngle}°, hold for ${holdSeconds} seconds when reached, and release slowly. Press "Start Guided Exercise" whenever you are ready.`;
  }

  // Default helpful response with live context
  return `Right now you're set up for "${exerciseName}" at a ${targetAngle}° target for ${requiredReps} reps (${holdSeconds}s hold). ${ctx.isSerialConnected ? 'Your glove is connected and ready.' : 'Connect your ESP32 glove via USB or ask me how to perform this exercise, calibrate sensors, or troubleshoot reps.'}`;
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
          temperature: 0.5,
          maxOutputTokens: 260,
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
          temperature: 0.4,
          maxOutputTokens: 320,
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
