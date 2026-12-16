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
import { angleToPercent } from '../../hooks/useGuidedPhysio';
import {
  Ghost,
  Volume2,
  VolumeX,
  Play,
  Square,
  Timer,
  CheckCircle2,
  Rotate3d,
} from 'lucide-react';

const PHASE_LABELS = {
  IDLE:      { text: 'READY',          color: '#95B2CC', bg: 'rgba(149,178,204,0.12)' },
  BENDING:   { text: 'BEND SLOWLY',    color: '#22D3EE', bg: 'rgba(34,211,238,0.15)' },
  HOLDING:   { text: 'HOLD TARGET',    color: '#34D399', bg: 'rgba(52,211,153,0.18)' },
  RELEASE:   { text: 'SLOWLY RELEASE', color: '#FBBF24', bg: 'rgba(251,191,36,0.15)' },
  COMPLETED: { text: 'COMPLETED',      color: '#34D399', bg: 'rgba(52,211,153,0.2)' },
};

// Smoothly animates the prescribed target exercise cycle on the Ghost Hand
function getPrescribedGhostPose(elapsedSec, targetIds, targetAngle, holdSeconds) {
  const restPct = 6;
  const peakPct = angleToPercent(targetAngle);
  const rampSec = 1.6;
  const holdDur = Math.max(1, holdSeconds || 3);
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
  const sharedRotRef = useRef({ x: 0.12, y: -0.42 });
  const [ghostCycle, setGhostCycle] = useState(() =>
    getPrescribedGhostPose(0, guidedPhysio.activeTargetConfig.fingers, guidedPhysio.prescription.targetAngle, guidedPhysio.prescription.holdSeconds)
  );

  // Continuous Ghost Hand exercise demonstration matched to the therapist prescription
  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    const tick = (now) => {
      setGhostCycle(
        getPrescribedGhostPose(
          (now - start) / 1000,
          guidedPhysio.activeTargetConfig.fingers,
          guidedPhysio.prescription.targetAngle,
          guidedPhysio.prescription.holdSeconds
        )
      );
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [guidedPhysio.activeTargetConfig.fingers, guidedPhysio.prescription.targetAngle, guidedPhysio.prescription.holdSeconds]);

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
          className="mb-6 p-4 rounded-xl flex flex-col gap-3"
          style={{
            background: '#0F1E30',
            border: guidedPhysio.guidedActive
              ? '1px solid rgba(34,211,238,0.5)'
              : '1px solid #26354A',
          }}
        >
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
                    Prescribed: {guidedPhysio.activeTargetConfig.label}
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
                  Target Angle: <span className="text-cyan-400 font-mono font-semibold">{guidedPhysio.prescription.targetAngle}°</span>
                  {' · '}Required Reps: <span className="text-emerald-400 font-mono font-semibold">{guidedPhysio.guidedReps}/{guidedPhysio.prescription.repsTarget}</span>
                  {' · '}Hold Time: <span className="text-slate-200 font-mono">{guidedPhysio.prescription.holdSeconds}s</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Camera presets controlling BOTH hands synchronously */}
              <div className="flex items-center gap-1 mr-1">
                <Rotate3d className="w-3.5 h-3.5 text-slate-400 mr-1" />
                {[
                  { label: '3/4', x: 0.12, y: -0.42 },
                  { label: 'Side', x: 0.06, y: -1.45 },
                  { label: 'Front', x: 0.05, y: 0 },
                  { label: 'Top', x: 0.88, y: -0.25 },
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
                  Target: {guidedPhysio.prescription.targetAngle}°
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
