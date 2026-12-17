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
    'You are Dexter, a calm, friendly hand physiotherapist talking naturally with an adult patient.',
    'Handle general conversation and greetings warmly like a real human clinician, and gently steer the chat toward their hand rehabilitation.',
    'For greetings or casual chat, welcome them, ask if they are ready to start exercising or what is on their mind, and proactively follow up by asking if they need help getting started.',
    'Never use childish metaphors or ELI5 analogies (such as holding an egg or picking up a coin), and avoid engineering jargon (ADC, pins, firmware) unless asked.',
    'Keep answers brief and natural (1 to 3 clear sentences, no markdown) for both text and spoken replies.',
    'If the patient mentions sharp pain, numbness, or swelling, advise them to stop, rest their hand, and check with their doctor.',
    '',
    'BACKGROUND SESSION CONTEXT (only reference when relevant to what the patient asked):',
    `- Exercise: ${exerciseName} (${exerciseDesc})`,
    `- Goal: bend to around ${targetAngle}°, hold for ${holdSeconds} seconds, ${completedReps} of ${requiredReps} reps done`,
    `- Session state: ${mode}`,
    `- Glove status: ${gloveStatus}`,
    `- Current finger movement: ${fingerSummary}`,
  ].join('\n');
}

function buildGeminiContents(history = [], latestParts = []) {
  const valid = (history || []).filter(
    (item) => item && item.text && item.id !== 'welcome' && !String(item.id || '').startsWith('welcome-'),
  );

  const turns = [];
  for (const item of valid.slice(-8)) {
    const role = item.role === 'assistant' ? 'model' : 'user';
    if (turns.length === 0 && role === 'model') continue;
    if (turns.length > 0 && turns[turns.length - 1].role === role) {
      turns[turns.length - 1].parts.push({ text: item.text });
    } else {
      turns.push({ role, parts: [{ text: item.text }] });
    }
  }

  if (turns.length > 0 && turns[turns.length - 1].role === 'user') {
    turns.pop();
  }

  turns.push({ role: 'user', parts: latestParts });
  return turns;
}

/**
 * Smart offline/free fallback responder using live exercise & glove context.
 */
export function generateLocalPhysioReply(userText, ctx = {}) {
  const q = (userText || '').toLowerCase().trim();
  const exerciseName = ctx.exerciseLabel || 'Hand Flexion';

  // Casual greetings & normal human conversation steered gently toward exercise
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|hii+|heyy+)\b[!.? ]*$/.test(q) || /\b(hello|hi dexter|hey dexter)\b/.test(q)) {
    return "Hi there! Are you ready to start exercising, or tell me what's on your mind? If you need help getting started, just let me know.";
  }
  if (/(how are you|how's it going|how are u)/.test(q)) {
    return "Doing well, thank you! How is your hand feeling—are you ready to start exercising, or do you need help getting started?";
  }
  if (/(who are you|what can you do|your name)/.test(q)) {
    return "I'm Dexter, your physiotherapy assistant. Tell me what's on your mind, or let me know if you need help starting your hand exercise.";
  }
  if (/^(thanks|thank you|thx|ok|okay|got it|cool|great|fine|good)\b[!.? ]*$/.test(q)) {
    return "You're welcome! Let me know when you're ready to start exercising or if you need any help.";
  }
  if (/^(bye|goodbye|see you|see ya)\b[!.? ]*$/.test(q)) {
    return 'Take care, and rest your hand well between sessions!';
  }

  // Pain / safety
  if (/(pain|hurt|ache|sharp|numb|tingl|swell|sore|discomfort)/.test(q)) {
    return 'Stop the exercise and let your hand rest flat. Mild stiffness is normal during recovery, but sharp pain or numbness means you should pause and check with your doctor.';
  }

  // ESP32 / connection
  if (/(esp32|connect|usb|serial|glove|disconnect|cable|port|bluetooth)/.test(q)) {
    if (ctx.isSerialConnected) {
      return 'Your glove is already connected and tracking your hand. If the hand on screen feels slightly off, run a quick Flat and Bent calibration below.';
    }
    return 'Plug your glove cable into the computer, click Connect ESP32 at the top in Chrome or Edge, and select your USB port.';
  }

  // Rep counting / calibration / sensor issues
  if (/(rep|count|not working|calibrate|calibration|zero|stuck|accurate|accuracy|sensor|flex)/.test(q)) {
    return 'Click Start Guided Exercise, bend smoothly until you match the blue guide hand, hold briefly, and relax back open so each repetition registers.';
  }

  // Ghost hand / how to use
  if (/(ghost|3d|blue hand|left hand|right hand|angle|rotate|camera)/.test(q)) {
    return 'Follow the pace and curl of the blue guide hand on the left with your own hand. You can drag either hand on screen to check your posture from any angle.';
  }

  // Specific exercises
  if (/(pinch)/.test(q)) {
    return 'Bring your thumb and index fingertips smoothly together, hold steadily for a few seconds, and relax them back apart.';
  }
  if (/(extension|spread|open)/.test(q)) {
    return 'Start with your fingers lightly curled, then straighten and spread them open smoothly without straining your joints.';
  }
  if (/(sequential|one by one|isolation|thumb|index|middle|ring|little)/.test(q)) {
    return 'Keep your wrist steady and slowly curl one finger at a time while letting the other fingers rest naturally.';
  }

  // How to do current exercise / instructions
  if (/(how|do i|start|guide|instruct|what should|explain|current|exercise|stiff|warm)/.test(q)) {
    return `For ${exerciseName}, curl smoothly to match the blue guide hand, hold briefly at the target bend, and slowly relax back out. Warm your hand gently beforehand if it feels stiff.`;
  }

  // Default helpful response with live context
  return `You're set up for ${exerciseName}—move smoothly at a comfortable pace and relax completely between repetitions.`;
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
  const contents = buildGeminiContents(history, [{ text: message }]);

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
    'Return ONLY valid JSON with two string fields: {"transcript": "<exact words user spoke>", "reply": "<your natural, human reply as Dexter>"}.',
    'If the audio is silent or unintelligible, set "transcript" to "" and give a short, natural prompt asking them to repeat or use text.',
  ].join('\n');

  const contents = buildGeminiContents(history, [
    {
      inline_data: {
        mime_type: mimeType,
        data: audioBase64,
      },
    },
    {
      text: 'Transcribe what I said in the audio and respond naturally as Dexter in JSON: {"transcript":"...","reply":"..."}',
    },
  ]);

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
