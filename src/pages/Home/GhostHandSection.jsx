/**
 * pages/Home/GhostHandSection.jsx
 *
 * Separate 50/50 Guided Ghost-Hand Exercise Section:
 *   - Left Half: Exercise to Be Done (Target 3D Ghost Hand executing the prescribed motion)
 *   - Right Half: What Is Being Done by Patient (Live 3D Patient Hand driven by ESP32 sensors)
 *   - Both 3D hands share synchronized 360° drag rotation & camera presets so bending can
 *     be compared directly from every angle.
 */

import { useEffect, useRef, useState } from 'react';
import SectionTitle from '../../components/common/SectionTitle';
import SingleHand3DCanvas from '../../components/hand/GhostHand3D';
import { angleToPercent, PRESCRIPTION_TARGETS } from '../../hooks/useGuidedPhysio';
import {
  Ghost,
  Volume2,
  VolumeX,
  Play,
  Square,
  Timer,
  CheckCircle2,
  Rotate3d,
  Stethoscope,
  Sliders,
  BellRing,
  BellOff,
  AlertTriangle,
} from 'lucide-react';

const PHASE_LABELS = {
  IDLE:      { text: 'READY',          color: '#95B2CC', bg: 'rgba(149,178,204,0.12)' },
  BENDING:   { text: 'BEND SLOWLY',    color: '#22D3EE', bg: 'rgba(34,211,238,0.15)' },
  HOLDING:   { text: 'HOLD TARGET',    color: '#34D399', bg: 'rgba(52,211,153,0.18)' },
  RELEASE:   { text: 'SLOWLY RELEASE', color: '#FBBF24', bg: 'rgba(251,191,36,0.15)' },
  COMPLETED: { text: 'COMPLETED',      color: '#34D399', bg: 'rgba(52,211,153,0.2)' },
};

// Smoothly animates the prescribed or selected exercise cycle on the 3D Ghost Hand
function getPrescribedGhostPose(elapsedSec, targetId, targetIds, targetAngle, holdSeconds) {
  const restPct = 6;
  const peakPct = angleToPercent(targetAngle);
  const rampSec = 1.6;
  const holdDur = Math.max(1, holdSeconds || 3);
  const order = ['thumb', 'index', 'middle', 'ring', 'little'];

  const safeElapsed = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);

  // Sequential single-finger curl ("Finger Flexion") or sequential open ("Finger Extension")
  if (targetId === 'finger-flexion' || targetId === 'finger-extension') {
    const isExt = targetId === 'finger-extension';
    const perFingerSec = 1.8;
    const totalSeq = perFingerSec * order.length;
    const t = safeElapsed % totalSeq;
    const activeIdx = Math.min(order.length - 1, Math.max(0, Math.floor(t / perFingerSec)));
    const localT = (t % perFingerSec) / perFingerSec;
    const pulse = Math.sin(localT * Math.PI); // 0 -> 1 -> 0 smooth pulse
    const targets = {};
    order.forEach((fid, idx) => {
      if (isExt) {
        targets[fid] = idx === activeIdx ? Math.round(peakPct - pulse * (peakPct - restPct)) : peakPct;
      } else {
        targets[fid] = idx === activeIdx ? Math.round(restPct + pulse * (peakPct - restPct)) : restPct;
      }
    });
    const activeName = order[activeIdx].charAt(0).toUpperCase() + order[activeIdx].slice(1);
    return {
      cueLabel: `${isExt ? 'Extend' : 'Flex'} ${activeName}`,
      angle: Math.round(((isExt ? (peakPct - pulse * (peakPct - restPct)) : (restPct + pulse * (peakPct - restPct))) / 100) * 90),
      targets,
    };
  }

  // Hand Extension: start flexed -> open wide & hold extended -> relax
  if (targetId === 'hand-extension') {
    const totalSec = 0.8 + rampSec + holdDur + rampSec;
    const t = safeElapsed % totalSec;
    let curPct = peakPct;
    let cueLabel = 'Start Flexed';
    if (t < 0.8) {
      curPct = peakPct;
      cueLabel = `Start Flexed (${targetAngle}°)`;
    } else if (t < 0.8 + rampSec) {
      const u = (t - 0.8) / rampSec;
      const ease = u * u * (3 - 2 * u);
      curPct = peakPct - ease * (peakPct - restPct);
      cueLabel = 'Extend Fingers Wide (0°)';
    } else if (t < 0.8 + rampSec + holdDur) {
      curPct = restPct;
      const rem = Math.ceil(0.8 + rampSec + holdDur - t);
      cueLabel = `Hold Extended (${rem}s)`;
    } else {
      const u = (t - (0.8 + rampSec + holdDur)) / rampSec;
      const ease = u * u * (3 - 2 * u);
      curPct = restPct + ease * (peakPct - restPct);
      cueLabel = 'Relax Gently';
    }
    const rounded = Math.round(curPct);
    return {
      cueLabel,
      angle: Math.round((rounded / 100) * 90),
      targets: { thumb: rounded, index: rounded, middle: rounded, ring: rounded, little: rounded },
    };
  }

  // Standard flexion hold cycle (Hand Flexion, Pinch Movement, Single-Finger Isolation)
  const totalSec = 0.8 + rampSec + holdDur + rampSec;
  const t = elapsedSec % totalSec;
  let curPct = restPct;
  let cueLabel = 'Ready';
  if (t < 0.8) {
    curPct = restPct;
    cueLabel = 'Starting Position (0°)';
  } else if (t < 0.8 + rampSec) {
    const u = (t - 0.8) / rampSec;
    const ease = u * u * (3 - 2 * u);
    curPct = restPct + ease * (peakPct - restPct);
    cueLabel = `Bend to ${targetAngle}°`;
  } else if (t < 0.8 + rampSec + holdDur) {
    curPct = peakPct;
    const rem = Math.ceil(0.8 + rampSec + holdDur - t);
    cueLabel = `Hold ${targetAngle}° (${rem}s)`;
  } else {
    const u = (t - (0.8 + rampSec + holdDur)) / rampSec;
    const ease = u * u * (3 - 2 * u);
    curPct = peakPct - ease * (peakPct - restPct);
    cueLabel = 'Release Slowly';
  }

  const rounded = Math.round(curPct);
  return {
    cueLabel,
    angle: Math.round((rounded / 100) * 90),
    targets: {
      thumb:  targetIds.includes('thumb')  ? rounded : 6,
      index:  targetIds.includes('index')  ? rounded : 6,
      middle: targetIds.includes('middle') ? rounded : 6,
      ring:   targetIds.includes('ring')   ? rounded : 6,
      little: targetIds.includes('little') ? rounded : 6,
    },
  };
}

export default function GhostHandSection({ fingers = [], guidedPhysio, isLight = false }) {
  const sharedRotRef = useRef({ x: 0.12, y: 0.35 });
  const activeEx = guidedPhysio.activeExercise || guidedPhysio.prescription;
  const isCustomMode = guidedPhysio.exerciseMode === 'custom';

  const [ghostCycle, setGhostCycle] = useState(() =>
    getPrescribedGhostPose(0, activeEx.targetId, guidedPhysio.activeTargetConfig.fingers, activeEx.targetAngle, activeEx.holdSeconds)
  );

  // Continuous Ghost Hand exercise demonstration matched to active mode (Therapist Prescribed or Custom)
  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    const tick = (now) => {
      setGhostCycle(
        getPrescribedGhostPose(
          (now - start) / 1000,
          activeEx.targetId,
          guidedPhysio.activeTargetConfig.fingers,
          activeEx.targetAngle,
          activeEx.holdSeconds
        )
      );
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeEx.targetId, guidedPhysio.activeTargetConfig.fingers, activeEx.targetAngle, activeEx.holdSeconds]);

  const handleModeChange = (mode) => {
    if (guidedPhysio.guidedActive) {
      guidedPhysio.stopGuidedSession();
    }
    guidedPhysio.setExerciseMode(mode);
  };

  const fingerMap = {};
  fingers.forEach(f => { fingerMap[f.id] = f; });
  const livePercentages = {
    thumb:  fingerMap.thumb?.percent  ?? 0,
    index:  fingerMap.index?.percent  ?? 0,
    middle: fingerMap.middle?.percent ?? 0,
    ring:   fingerMap.ring?.percent   ?? 0,
    little: fingerMap.little?.percent ?? 0,
  };

  const phaseInfo = PHASE_LABELS[guidedPhysio.phase] || PHASE_LABELS.IDLE;

  return (
    <section id="ghost-hand" className="py-12" style={{ background: '#08111F' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionTitle
          title="GUIDED GHOST-HAND THERAPY"
          subtitle="Compare the target 3D Ghost Hand exercise on the left with your live movement on the right — drag either hand to inspect from all angles."
        />

        {/* Shared Controls & Voice Guidance Bar */}
        <div
          className="mb-6 p-4 rounded-xl flex flex-col gap-3.5"
          style={{
            background: '#0F1E30',
            border: guidedPhysio.guidedActive
              ? '1px solid rgba(34,211,238,0.5)'
              : '1px solid #26354A',
          }}
        >
          {/* Mode Switcher: Therapist Prescribed vs Choose Exercise */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
            style={{ borderColor: isLight ? 'rgba(148,163,184,0.28)' : 'rgba(255,255,255,0.08)' }}
          >
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Exercise Source
            </span>
            <div
              className="inline-flex p-1 rounded-lg gap-1"
              style={{
                background: isLight ? 'rgba(226,232,240,0.75)' : '#08111F',
                border: isLight ? '1px solid rgba(148,163,184,0.35)' : '1px solid #1E3048',
              }}
            >
              <button
                type="button"
                onClick={() => handleModeChange('prescribed')}
                className="px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-all"
                style={{
                  background: !isCustomMode
                    ? (isLight ? '#2563EB' : 'rgba(34,211,238,0.18)')
                    : 'transparent',
                  color: !isCustomMode
                    ? (isLight ? '#FFFFFF' : '#67E8F9')
                    : (isLight ? '#475569' : '#94A3B8'),
                  border: !isCustomMode && !isLight ? '1px solid rgba(34,211,238,0.4)' : '1px solid transparent',
                }}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Therapist Prescribed</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('custom')}
                className="px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-all"
                style={{
                  background: isCustomMode
                    ? (isLight ? '#2563EB' : 'rgba(59,130,246,0.22)')
                    : 'transparent',
                  color: isCustomMode
                    ? (isLight ? '#FFFFFF' : '#93C5FD')
                    : (isLight ? '#475569' : '#94A3B8'),
                  border: isCustomMode && !isLight ? '1px solid rgba(59,130,246,0.45)' : '1px solid transparent',
                }}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Choose Exercise</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{
                  background: 'rgba(34,211,238,0.14)',
                  border: '1px solid rgba(34,211,238,0.35)',
                }}
              >
                <Ghost className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-600 text-sm text-white">
                    {isCustomMode ? 'Selected' : 'Prescribed'}: {guidedPhysio.activeTargetConfig.label}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider"
                    style={{
                      background: phaseInfo.bg,
                      color: phaseInfo.color,
                      border: `1px solid ${phaseInfo.color}44`,
                    }}
                  >
                    {phaseInfo.text}
                  </span>
                  {guidedPhysio.phase === 'HOLDING' && guidedPhysio.holdRemaining > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 animate-pulse">
                      <Timer className="w-3 h-3" />
                      Hold: {guidedPhysio.holdRemaining}s
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Target Angle: <span className="text-cyan-400 font-mono font-semibold">{activeEx.targetAngle}°</span>
                  {' · '}Required Reps: <span className="text-emerald-400 font-mono font-semibold">{guidedPhysio.guidedReps}/{activeEx.repsTarget}</span>
                  {' · '}Hold Time: <span className="text-slate-200 font-mono">{activeEx.holdSeconds}s</span>
                </p>
                {guidedPhysio.activeTargetConfig.description && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {guidedPhysio.activeTargetConfig.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Camera presets controlling BOTH hands synchronously */}
              <div className="flex items-center gap-1 mr-1">
                <Rotate3d className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {[
                  { label: '3/4', x: 0.12, y: 0.35 },
                  { label: 'Side', x: 0.06, y: 1.45 },
                  { label: 'Front', x: 0.05, y: 0 },
                  { label: 'Top', x: 0.88, y: 0.25 },
                ].map(p => (
                  <button
                    key={p.label}
                    onClick={() => { sharedRotRef.current = { x: p.x, y: p.y }; }}
                    className="px-2 py-1 rounded text-[10px] font-mono border border-[#2A3F58] text-slate-300 hover:border-cyan-400 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => guidedPhysio.setVoiceEnabled(v => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-all"
                style={{
                  background: guidedPhysio.voiceEnabled ? 'rgba(59,130,246,0.16)' : 'transparent',
                  borderColor: guidedPhysio.voiceEnabled ? 'rgba(59,130,246,0.5)' : '#2A3F58',
                  color: guidedPhysio.voiceEnabled ? '#93C5FD' : '#7090B0',
                }}
              >
                {guidedPhysio.voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{guidedPhysio.voiceEnabled ? 'Voice ON' : 'Voice Muted'}</span>
              </button>

              <button
                type="button"
                onClick={() => guidedPhysio.setAlertsEnabled(v => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-all"
                style={{
                  background: guidedPhysio.alertsEnabled ? 'rgba(245,158,11,0.16)' : 'transparent',
                  borderColor: guidedPhysio.alertsEnabled ? 'rgba(245,158,11,0.55)' : '#2A3F58',
                  color: guidedPhysio.alertsEnabled ? '#FCD34D' : '#7090B0',
                }}
              >
                {guidedPhysio.alertsEnabled ? <BellRing className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                <span>{guidedPhysio.alertsEnabled ? 'Alerts ON' : 'Alerts OFF'}</span>
              </button>

              <button
                onClick={guidedPhysio.guidedActive
                  ? guidedPhysio.stopGuidedSession
                  : () => guidedPhysio.startGuidedSession()
                }
                className="px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                style={{
                  background: guidedPhysio.guidedActive ? 'rgba(239,68,68,0.18)' : 'rgba(16,185,129,0.9)',
                  border: guidedPhysio.guidedActive ? '1px solid rgba(239,68,68,0.45)' : '1px solid rgba(52,211,153,0.8)',
                  color: guidedPhysio.guidedActive ? '#FCA5A5' : '#06281E',
                }}
              >
                {guidedPhysio.guidedActive ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop Guided</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Guided Exercise</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Inline Custom Exercise Picker (when "Choose Exercise" is selected) */}
          {isCustomMode && (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-lg"
              style={{
                background: isLight ? 'rgba(241,245,255,0.85)' : '#08111F',
                border: isLight ? '1px solid rgba(148,163,184,0.35)' : '1px solid #1E3048',
              }}
            >
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">
                  Finger / Movement
                </label>
                <select
                  value={guidedPhysio.customPrescription.targetId}
                  onChange={e => guidedPhysio.setCustomPrescription(p => ({ ...p, targetId: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-md text-xs text-white bg-[#0F1E30] border border-[#2A3F58] focus:outline-none focus:border-cyan-400"
                >
                  {PRESCRIPTION_TARGETS.map(t => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-mono mb-1">
                  <span className="text-slate-400 uppercase">Target Angle</span>
                  <span className="text-cyan-400 font-bold">{guidedPhysio.customPrescription.targetAngle}°</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={guidedPhysio.customPrescription.targetAngle}
                  onChange={e => guidedPhysio.setCustomPrescription(p => ({ ...p, targetAngle: Number(e.target.value) }))}
                  className="w-full accent-cyan-400 cursor-pointer mt-1"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">
                  Required Reps
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={guidedPhysio.customPrescription.repsTarget}
                  onChange={e => guidedPhysio.setCustomPrescription(p => ({ ...p, repsTarget: Math.max(1, Number(e.target.value)) }))}
                  className="w-full px-2.5 py-1.5 rounded-md text-xs text-white bg-[#0F1E30] border border-[#2A3F58] font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">
                  Hold Duration (sec)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={guidedPhysio.customPrescription.holdSeconds}
                  onChange={e => guidedPhysio.setCustomPrescription(p => ({ ...p, holdSeconds: Math.max(1, Number(e.target.value)) }))}
                  className="w-full px-2.5 py-1.5 rounded-md text-xs text-white bg-[#0F1E30] border border-[#2A3F58] font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}

          {/* Voice Cue Bar */}
          <div
            className="px-3.5 py-2 rounded-lg flex items-center justify-between gap-3 text-xs"
            style={{ background: '#08111F', border: '1px solid #1E3048' }}
          >
            <div className="flex items-center gap-2 text-slate-300">
              <Volume2 className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
              <span className="font-mono text-[11px] text-cyan-400 uppercase">Voice Cue:</span>
              <span className="text-white font-medium">"{guidedPhysio.voiceCaption}"</span>
            </div>
            {guidedPhysio.phase === 'COMPLETED' && (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Session Saved
              </span>
            )}
          </div>

          {/* Real-Time Form Alert Banner (when Alerts ON) */}
          {guidedPhysio.alertsEnabled && (
            <div
              className="px-3.5 py-2 rounded-lg flex items-center gap-2 text-xs transition-all"
              style={{
                background: guidedPhysio.activeAlert
                  ? 'rgba(245,158,11,0.14)'
                  : 'rgba(16,185,129,0.12)',
                border: guidedPhysio.activeAlert
                  ? '1px solid rgba(245,158,11,0.45)'
                  : '1px solid rgba(16,185,129,0.35)',
              }}
            >
              {guidedPhysio.activeAlert ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                  <span className="font-mono text-[11px] text-amber-300 uppercase">Alert:</span>
                  <span className="text-amber-100 font-medium">{guidedPhysio.activeAlert.message}</span>
                </>
              ) : (
                <>
                  <BellRing className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span className="font-mono text-[11px] text-emerald-300 uppercase">Alerts ON:</span>
                  <span className="text-emerald-100 font-medium">
                    Monitoring finger alignment — I’ll warn you if you bend the wrong finger or need to bend more.
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* 50 / 50 Split Screen: Left = Exercise to Be Done | Right = What Is Being Done */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* LEFT HALF: Exercise to Be Done (Target 3D Ghost Hand) */}
          <div
            className="p-6 rounded-xl flex flex-col gap-4"
            style={{
              background: '#0F1E30',
              border: '1px solid rgba(34,211,238,0.35)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="label-mono text-cyan-400">LEFT · EXERCISE TO BE DONE</span>
                <h3 className="font-display font-600 text-base text-white mt-0.5">
                  3D Ghost Hand Guide
                </h3>
              </div>
              <div className="text-right">
                <span className="font-mono text-lg font-bold text-cyan-400">
                  {ghostCycle.angle}°
                </span>
                <p className="text-[10px] font-mono text-slate-400">{ghostCycle.cueLabel}</p>
              </div>
            </div>

            <SingleHand3DCanvas
              percentages={ghostCycle.targets}
              isGhost
              ghostColor={guidedPhysio.isTargetReached ? '#10B981' : '#06B6D4'}
              isLight={isLight}
              sharedRotationRef={sharedRotRef}
            />

            <p className="text-[11px] font-mono text-center text-slate-400">
              FOLLOW THIS TARGET MOTION · DRAG TO INSPECT ANGLE
            </p>
          </div>

          {/* RIGHT HALF: What Is Being Done by Patient (Live 3D Patient Hand) */}
          <div
            className="p-6 rounded-xl flex flex-col gap-4"
            style={{
              background: '#0F1E30',
              border: guidedPhysio.isTargetReached
                ? '1px solid rgba(52,211,153,0.5)'
                : '1px solid #26354A',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="label-mono text-electric-400">RIGHT · WHAT PATIENT IS DOING</span>
                <h3 className="font-display font-600 text-base text-white mt-0.5">
                  Live Patient 3D Hand
                </h3>
              </div>
              <div className="text-right">
                <span
                  className="font-mono text-lg font-bold"
                  style={{ color: guidedPhysio.isTargetReached ? '#34D399' : '#60A5FA' }}
                >
                  {guidedPhysio.currentTargetAngle}°
                </span>
                <p className="text-[10px] font-mono text-slate-400">
                  Target: {activeEx.targetAngle}°
                </p>
              </div>
            </div>

            <SingleHand3DCanvas
              percentages={livePercentages}
              isGhost={false}
              isLight={isLight}
              sharedRotationRef={sharedRotRef}
            />

            <p className="text-[11px] font-mono text-center text-slate-400">
              LIVE GLOVE RESPONSE · SYNCED 3D ORIENTATION
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
