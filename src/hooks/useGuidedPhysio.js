/**
 * hooks/useGuidedPhysio.js
 *
 * Closed-Loop Guided Physiotherapy Engine:
 *   - Manages Patient Records & Prescriptions (Physio Portal)
 *   - Computes Ghost-Hand Target Angles for Live Hand Visualization
 *   - Drives the Browser Voice Assistant state machine (Bend -> Target Reached -> Hold 3,2,1 -> Release)
 *   - Automatically records completed sessions into Patient Progress Records
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { speakInstruction, stopVoice } from '../services/voice/voiceAssistant';

const PATIENTS_KEY = 'dexter_physio_patients_v3';
const RECORDS_KEY = 'dexter_physio_records_v2';

export const PRESCRIPTION_TARGETS = [
  {
    id: 'all',
    label: 'Hand Flexion (All Fingers)',
    fingers: ['thumb', 'index', 'middle', 'ring', 'little'],
    description: 'Gently curl all fingers into a fist, then slowly open. Targets flexor tendons & grip.',
  },
  {
    id: 'hand-extension',
    label: 'Hand Extension (Spread & Open)',
    fingers: ['thumb', 'index', 'middle', 'ring', 'little'],
    description: 'Open fingers wide and extend straight from a flexed hold. Strengthens extensors.',
  },
  {
    id: 'pinch',
    label: 'Pinch Movement (Thumb & Index)',
    fingers: ['thumb', 'index'],
    description: 'Bring thumb and index finger together in a precise pinch for fine motor control.',
  },
  {
    id: 'finger-flexion',
    label: 'Finger Flexion (Sequential Curl)',
    fingers: ['thumb', 'index', 'middle', 'ring', 'little'],
    description: 'Curl each finger independently one at a time for isolated tendon conditioning.',
  },
  {
    id: 'finger-extension',
    label: 'Finger Extension (Sequential Open)',
    fingers: ['thumb', 'index', 'middle', 'ring', 'little'],
    description: 'Straighten each finger fully one by one to build dorsal extensor independence.',
  },
  {
    id: 'thumb',
    label: 'Thumb Isolation',
    fingers: ['thumb'],
    description: 'Practice isolated thumb opposition across the palm.',
  },
  {
    id: 'index',
    label: 'Index Finger Isolation',
    fingers: ['index'],
    description: 'Isolated index finger flexion and extension control.',
  },
  {
    id: 'middle',
    label: 'Middle Finger Isolation',
    fingers: ['middle'],
    description: 'Isolated middle finger flexion and extension control.',
  },
  {
    id: 'ring',
    label: 'Ring Finger Isolation',
    fingers: ['ring'],
    description: 'Isolated ring finger flexion and extension control.',
  },
  {
    id: 'little',
    label: 'Little Finger Isolation',
    fingers: ['little'],
    description: 'Isolated little finger flexion and extension control.',
  },
];

const DEFAULT_PATIENTS = [
  {
    id: 'PATIENT-1',
    name: 'Patient',
    therapist: 'Doctor',
  },
];

const DEFAULT_RECORDS = [];

function loadJson(key, fallback, allowEmpty = false) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && (allowEmpty || parsed.length > 0)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

export function percentToAngle(percent) {
  return Math.round((Math.max(0, Math.min(100, percent)) / 100) * 90);
}

export function angleToPercent(angle) {
  return Math.round((Math.max(0, Math.min(90, angle)) / 90) * 100);
}

const PRESCRIPTION_KEY = 'dexter_physio_prescription_v2';

export function useGuidedPhysio(fingers = []) {
  const [patients, setPatients] = useState(() => loadJson(PATIENTS_KEY, DEFAULT_PATIENTS));
  const [selectedPatientId, setSelectedPatientId] = useState(() => loadJson(PATIENTS_KEY, DEFAULT_PATIENTS)[0].id);
  const [records, setRecords] = useState(() => loadJson(RECORDS_KEY, DEFAULT_RECORDS, true));

  const [prescription, setPrescription] = useState(() => {
    try {
      const raw = localStorage.getItem(PRESCRIPTION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.targetId) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return {
      targetId: 'all',
      targetAngle: 70,
      repsTarget: 5,
      holdSeconds: 3,
    };
  });

  const [exerciseMode, setExerciseMode] = useState('prescribed'); // 'prescribed' | 'custom'
  const [customPrescription, setCustomPrescription] = useState({
    targetId: 'pinch',
    targetAngle: 65,
    repsTarget: 5,
    holdSeconds: 3,
  });

  const [ghostEnabled, setGhostEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [activeAlert, setActiveAlert] = useState(null);
  const [guidedActive, setGuidedActive] = useState(false);

  // Guided state machine: 'IDLE' | 'BENDING' | 'HOLDING' | 'RELEASE' | 'COMPLETED'
  const [phase, setPhase] = useState('IDLE');
  const [holdRemaining, setHoldRemaining] = useState(0);
  const [guidedReps, setGuidedReps] = useState(0);
  const [voiceCaption, setVoiceCaption] = useState('Select a prescription and start Guided Mode.');

  // Refs for session metrics & timers
  const phaseRef = useRef('IDLE');
  const holdTimerRef = useRef(null);
  const holdSamplesRef = useRef([]);
  const repAvgAnglesRef = useRef([]);
  const repAccuraciesRef = useRef([]);
  const sessionSavedRef = useRef(false);
  const guidedRepsRef = useRef(0);
  const voiceEnabledRef = useRef(voiceEnabled);
  const lastAlertSpokenAtRef = useRef(0);
  const lastAlertTypeRef = useRef('');

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const selectedPatient = useMemo(
    () => patients.find(p => p.id === selectedPatientId) || patients[0],
    [patients, selectedPatientId]
  );

  const activeExercise = useMemo(
    () => (exerciseMode === 'custom' ? customPrescription : prescription),
    [exerciseMode, customPrescription, prescription]
  );

  const activeTargetConfig = useMemo(
    () => PRESCRIPTION_TARGETS.find(t => t.id === activeExercise.targetId) || PRESCRIPTION_TARGETS[0],
    [activeExercise.targetId]
  );

  // Persist patients, records & active prescription
  useEffect(() => {
    try { localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients)); } catch { /* ignore */ }
  }, [patients]);

  useEffect(() => {
    try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch { /* ignore */ }
  }, [records]);

  useEffect(() => {
    try { localStorage.setItem(PRESCRIPTION_KEY, JSON.stringify(prescription)); } catch { /* ignore */ }
  }, [prescription]);

  const addPatient = useCallback((patientData = {}) => {
    const clean = {
      id: patientData.id || 'PATIENT-1',
      name: 'Patient',
      therapist: 'Doctor',
    };
    setPatients([clean]);
    setSelectedPatientId(clean.id);
    return clean;
  }, []);

  // Compute current angle of the prescribed target finger(s)
  const currentTargetAngle = useMemo(() => {
    if (!fingers || fingers.length === 0) return 0;
    const targetFingers = fingers.filter(f => activeTargetConfig.fingers.includes(f.id));
    if (targetFingers.length === 0) return 0;
    const avgPct = targetFingers.reduce((acc, f) => acc + (f.percent || 0), 0) / targetFingers.length;
    return percentToAngle(avgPct);
  }, [fingers, activeTargetConfig]);

  // Ghost Hand target percentages per finger
  const ghostTargets = useMemo(() => {
    const targetPct = angleToPercent(activeExercise.targetAngle);
    return {
      thumb:  activeTargetConfig.fingers.includes('thumb')  ? targetPct : 10,
      index:  activeTargetConfig.fingers.includes('index')  ? targetPct : 10,
      middle: activeTargetConfig.fingers.includes('middle') ? targetPct : 10,
      ring:   activeTargetConfig.fingers.includes('ring')   ? targetPct : 10,
      little: activeTargetConfig.fingers.includes('little') ? targetPct : 10,
    };
  }, [activeExercise.targetAngle, activeTargetConfig]);

  const saveSessionRecord = useCallback((completedRepsCount, statusOverride) => {
    if (sessionSavedRef.current) return null;
    if (completedRepsCount <= 0 && statusOverride !== 'Completed') return null;

    sessionSavedRef.current = true;
    const avgAngle = repAvgAnglesRef.current.length > 0
      ? Math.round(repAvgAnglesRef.current.reduce((a, b) => a + b, 0) / repAvgAnglesRef.current.length)
      : Math.round(currentTargetAngle);

    const accuracy = repAccuraciesRef.current.length > 0
      ? Math.round(repAccuraciesRef.current.reduce((a, b) => a + b, 0) / repAccuraciesRef.current.length)
      : Math.max(0, Math.min(100, Math.round(100 - Math.abs(activeExercise.targetAngle - avgAngle))));

    const now = new Date();
    const newRecord = {
      id: `REC-${Date.now().toString().slice(-5)}`,
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      date: now.toISOString().slice(0, 10),
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      exercise: activeTargetConfig.label,
      targetAngle: activeExercise.targetAngle,
      holdSeconds: activeExercise.holdSeconds,
      repsTarget: activeExercise.repsTarget,
      repsCompleted: completedRepsCount,
      avgAngle,
      accuracy,
      status: statusOverride || (completedRepsCount >= activeExercise.repsTarget ? 'Completed' : 'Partial'),
    };

    setRecords(prev => [newRecord, ...prev]);
    return newRecord;
  }, [selectedPatient, activeTargetConfig, activeExercise, currentTargetAngle]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const say = useCallback((text, interrupt = true) => {
    setVoiceCaption(text);
    speakInstruction(text, { enabled: voiceEnabledRef.current, interrupt });
  }, []);

  const startGuidedSession = useCallback((customPrescription) => {
    clearHoldTimer();
    stopVoice();
    if (customPrescription) {
      setPrescription(customPrescription);
    }
    setGhostEnabled(true);
    setGuidedActive(true);
    setGuidedReps(0);
    guidedRepsRef.current = 0;
    repAvgAnglesRef.current = [];
    repAccuraciesRef.current = [];
    holdSamplesRef.current = [];
    sessionSavedRef.current = false;

    phaseRef.current = 'BENDING';
    setPhase('BENDING');
    setHoldRemaining(0);
    say('Bend your finger slowly.');
  }, [clearHoldTimer, say]);

  const stopGuidedSession = useCallback(() => {
    clearHoldTimer();
    stopVoice();
    if (guidedRepsRef.current > 0 && !sessionSavedRef.current) {
      saveSessionRecord(guidedRepsRef.current, 'Partial');
    }
    setGuidedActive(false);
    phaseRef.current = 'IDLE';
    setPhase('IDLE');
    setHoldRemaining(0);
    setVoiceCaption('Guided session stopped.');
  }, [clearHoldTimer, saveSessionRecord]);

  // State machine evaluation on live angle updates
  useEffect(() => {
    if (!guidedActive) return;

    const target = activeExercise.targetAngle;
    const reachThreshold = Math.max(15, target - 10);
    const releaseThreshold = Math.min(25, Math.round(target * 0.35));

    if (phaseRef.current === 'BENDING') {
      if (currentTargetAngle >= reachThreshold) {
        // Transition to HOLDING
        phaseRef.current = 'HOLDING';
        setPhase('HOLDING');
        holdSamplesRef.current = [currentTargetAngle];

        let remaining = activeExercise.holdSeconds;
        setHoldRemaining(remaining);
        say(`Target reached. Hold for ${remaining}.`, true);

        clearHoldTimer();
        holdTimerRef.current = setInterval(() => {
          remaining -= 1;
          if (remaining > 0) {
            setHoldRemaining(remaining);
            say(`${remaining}`, true);
          } else {
            clearHoldTimer();
            setHoldRemaining(0);

            // Compute rep stats
            const samples = holdSamplesRef.current;
            const repAvg = samples.length > 0
              ? samples.reduce((a, b) => a + b, 0) / samples.length
              : target;
            const diff = Math.abs(target - repAvg);
            const repAcc = Math.max(50, Math.min(100, Math.round(100 - (diff / Math.max(target, 1)) * 100)));

            repAvgAnglesRef.current.push(repAvg);
            repAccuraciesRef.current.push(repAcc);

            const nextReps = guidedRepsRef.current + 1;
            guidedRepsRef.current = nextReps;
            setGuidedReps(nextReps);

            if (nextReps >= activeExercise.repsTarget) {
              phaseRef.current = 'COMPLETED';
              setPhase('COMPLETED');
              setGuidedActive(false);
              saveSessionRecord(nextReps, 'Completed');
              say('Exercise complete. Great job! Progress saved to Physio Portal.', true);
            } else {
              phaseRef.current = 'RELEASE';
              setPhase('RELEASE');
              say('Slowly release.', true);
            }
          }
        }, 1000);
      }
    } else if (phaseRef.current === 'HOLDING') {
      holdSamplesRef.current.push(currentTargetAngle);
    } else if (phaseRef.current === 'RELEASE') {
      if (currentTargetAngle <= releaseThreshold) {
        phaseRef.current = 'BENDING';
        setPhase('BENDING');
        say('Bend your finger slowly.', true);
      }
    }
  }, [guidedActive, currentTargetAngle, activeExercise, clearHoldTimer, say, saveSessionRecord]);

  // Live Coaching Alerts (wrong finger, bend more, hold drop, extend wider, slow release)
  useEffect(() => {
    if (!alertsEnabled) {
      setActiveAlert(null);
      return;
    }

    const fingerAngles = (fingers || []).map((f) => ({
      id: f.id,
      label: f.name || (f.id.charAt(0).toUpperCase() + f.id.slice(1)),
      angle: percentToAngle(f.percent || 0),
    }));
    const targetIds = activeTargetConfig.fingers || [];
    const target = activeExercise.targetAngle ?? 70;
    const reachThreshold = Math.max(15, target - 10);
    const releaseThreshold = Math.min(25, Math.round(target * 0.35));
    const maxAnyAngle = fingerAngles.reduce((m, f) => Math.max(m, f.angle), 0);

    // Evaluate wrong-finger bending when exercise targets specific fingers (e.g. Pinch or single-finger isolation)
    const nonTargetBent = fingerAngles
      .filter((f) => !targetIds.includes(f.id))
      .sort((a, b) => b.angle - a.angle);

    let nextAlert = null;
    if (nonTargetBent.length > 0 && nonTargetBent[0].angle >= 28 && nonTargetBent[0].angle > currentTargetAngle + 8) {
      const wrong = nonTargetBent[0];
      const expectedText = targetIds.map((id) => id.charAt(0).toUpperCase() + id.slice(1)).join(' & ');
      nextAlert = {
        type: 'wrong-finger',
        message: `Wrong finger! You're bending your ${wrong.label} (${wrong.angle}°). Focus on ${expectedText}.`,
      };
    } else if (activeExercise.targetId === 'hand-extension' || activeExercise.targetId === 'finger-extension') {
      if ((guidedActive || maxAnyAngle > 15) && currentTargetAngle > 32) {
        nextAlert = {
          type: 'open-more',
          message: `Open wider — straighten your fingers out toward 0° (currently ${currentTargetAngle}°).`,
        };
      }
    } else if (phaseRef.current === 'HOLDING' && currentTargetAngle < reachThreshold - 8) {
      nextAlert = {
        type: 'hold-drop',
        message: `Hold dropped! Bend a little more to maintain ${target}°.`,
      };
    } else if (phaseRef.current === 'RELEASE' && currentTargetAngle > releaseThreshold + 14) {
      nextAlert = {
        type: 'release-more',
        message: 'Slowly open and relax your fingers back to flat.',
      };
    } else if ((guidedActive && phaseRef.current === 'BENDING') || (!guidedActive && maxAnyAngle > 8)) {
      if (currentTargetAngle < reachThreshold) {
        nextAlert = {
          type: 'bend-more',
          message: `Bend more — currently at ${currentTargetAngle}°, target is ${target}°.`,
        };
      }
    }

    setActiveAlert(nextAlert);

    if (nextAlert && voiceEnabledRef.current) {
      const now = Date.now();
      const cooldownMs = nextAlert.type !== lastAlertTypeRef.current ? 2400 : 4500;
      const avoidCountdownClash = phaseRef.current === 'HOLDING' && nextAlert.type !== 'hold-drop';
      if (!avoidCountdownClash && now - lastAlertSpokenAtRef.current >= cooldownMs) {
        lastAlertSpokenAtRef.current = now;
        lastAlertTypeRef.current = nextAlert.type;
        setVoiceCaption(nextAlert.message);
        speakInstruction(nextAlert.message, { enabled: true, interrupt: false });
      }
    }
  }, [alertsEnabled, fingers, activeTargetConfig, activeExercise, currentTargetAngle, guidedActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearHoldTimer();
      stopVoice();
    };
  }, [clearHoldTimer]);

  const patientRecords = useMemo(
    () => records.filter(r => r.patientId === selectedPatient.id),
    [records, selectedPatient.id]
  );

  const isTargetReached = ghostEnabled && currentTargetAngle >= Math.max(15, activeExercise.targetAngle - 10);

  return {
    patients,
    selectedPatient,
    selectedPatientId,
    setSelectedPatientId,
    addPatient,
    records,
    patientRecords,
    prescription,
    setPrescription,
    exerciseMode,
    setExerciseMode,
    customPrescription,
    setCustomPrescription,
    activeExercise,
    activeTargetConfig,
    ghostEnabled,
    setGhostEnabled,
    ghostTargets,
    voiceEnabled,
    setVoiceEnabled,
    alertsEnabled,
    setAlertsEnabled,
    activeAlert,
    guidedActive,
    phase,
    holdRemaining,
    guidedReps,
    voiceCaption,
    currentTargetAngle,
    isTargetReached,
    startGuidedSession,
    stopGuidedSession,
    saveSessionRecord,
  };
}
