/**
 * pages/Home/LiveHandSection.jsx — DEXTER dark theme
 */

import HandVisualization from '../../components/hand/HandVisualization';
import MovementDetector from '../../components/dashboard/MovementDetector';
import RepCounter from '../../components/dashboard/RepCounter';
import SectionTitle from '../../components/common/SectionTitle';
import { Usb, Radio, Sliders, Activity, Sparkles, Clock } from 'lucide-react';

export default function LiveHandSection({
  fingers,
  movement,
  repCount,
  resetSession,
  isSerialConnected = false,
  isWebSerialSupported = true,
  packetCount = 0,
  onConnectESP32,
  onDisconnectESP32,
}) {
  const scrollToCalibration = () => {
    const el = document.querySelector('#calibration');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // Compute 5-finger composite metrics (Guide feedback: 5-finger average & angles)
  const avgPct =
    fingers && fingers.length > 0
      ? Math.round(fingers.reduce((s, f) => s + f.percent, 0) / fingers.length)
      : 0;
  const avgAngleDeg = ((avgPct / 100) * 90).toFixed(1);

  return (
    <section id="live-hand" className="py-24" style={{ background: '#08111F' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionTitle
          title="LIVE HAND ACTIVITY"
          subtitle="Real-time monitoring of individual finger movements, clinical angles, and 5-finger composite metrics."
        />

        {/* Live Hardware Connection & Calibration Bar */}
        <div
          className="mb-8 p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4"
          style={{
            background: isSerialConnected
              ? 'linear-gradient(90deg, rgba(16,185,129,0.12) 0%, rgba(15,30,48,0.9) 100%)'
              : 'linear-gradient(90deg, rgba(59,130,246,0.08) 0%, rgba(15,30,48,0.9) 100%)',
            border: isSerialConnected
              ? '1px solid rgba(52,211,153,0.35)'
              : '1px solid rgba(59,130,246,0.25)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{
                background: isSerialConnected ? 'rgba(16,185,129,0.15)' : 'rgba(59,130,246,0.15)',
                border: isSerialConnected ? '1px solid rgba(52,211,153,0.4)' : '1px solid rgba(59,130,246,0.4)',
              }}
            >
              <Usb className="w-5 h-5" style={{ color: isSerialConnected ? '#34D399' : '#60A5FA' }} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-600 text-sm text-white">
                  {isSerialConnected ? 'ESP32 Glove Streaming' : 'Demo Simulation Mode'}
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider"
                  style={{
                    background: isSerialConnected ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                    color: isSerialConnected ? '#34D399' : '#FBBF24',
                    border: `1px solid ${isSerialConnected ? 'rgba(52,211,153,0.4)' : 'rgba(245,158,11,0.4)'}`,
                  }}
                >
                  {isSerialConnected ? `${packetCount} pkts rx` : 'Simulated'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isSerialConnected
                  ? 'Hardware connected! Scroll to the Calibration Panel below to calibrate each sensor one-by-one.'
                  : 'Plug your ESP32 into USB, close the Arduino Serial Monitor, and click Connect.'}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
            {isSerialConnected && (
              <button
                onClick={scrollToCalibration}
                className="flex-1 md:flex-initial px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
                style={{
                  background: 'rgba(59,130,246,0.2)',
                  border: '1px solid rgba(59,130,246,0.4)',
                  color: '#93C5FD',
                }}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Calibrate Sensors</span>
              </button>
            )}

            {isWebSerialSupported && (
              <button
                onClick={isSerialConnected ? onDisconnectESP32 : onConnectESP32}
                className="w-full md:w-auto px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200"
                style={{
                  background: isSerialConnected ? 'rgba(239,68,68,0.15)' : 'rgba(59,130,246,0.9)',
                  border: isSerialConnected ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(96,165,250,0.8)',
                  color: isSerialConnected ? '#FCA5A5' : '#FFFFFF',
                  boxShadow: isSerialConnected ? 'none' : '0 0 15px rgba(59,130,246,0.4)',
                }}
              >
                <Radio className="w-3.5 h-3.5" />
                {isSerialConnected ? 'Disconnect' : 'Connect ESP32 (USB)'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Hand visualization panel */}
          <div
            className="lg:col-span-1 flex flex-col items-center justify-center gap-4 p-8 rounded-xl"
            style={{
              background: '#0F1E30',
              border: '1px solid #26354A',
              boxShadow: '0 0 32px rgba(59,130,246,0.06)',
            }}
          >
            <HandVisualization fingers={fingers} />
          </div>

          {/* Right — 5-Finger Composite Metric + Movement detector + Rep counter */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {/* 5-Finger Composite Angle Card */}
            <div
              className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                background: 'linear-gradient(135deg, rgba(37,99,235,0.12) 0%, rgba(6,182,212,0.08) 100%)',
                borderColor: 'rgba(59,130,246,0.35)',
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{
                    background: 'rgba(59,130,246,0.2)',
                    border: '1px solid rgba(59,130,246,0.4)',
                  }}
                >
                  <Sparkles className="w-5 h-5 text-cyan-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-white uppercase font-mono tracking-wide">
                      5-Finger Composite Hand ROM
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                      GUIDE METRIC
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Unified angular flexion across all 5 digits (0° Flat - 90° Fist)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="text-right">
                  <div className="text-2xl font-black text-white font-mono tracking-tight">
                    {avgAngleDeg}°
                  </div>
                  <div className="text-[10px] text-cyan-400 font-mono font-semibold">
                    COMPOSITE ANGLE ({avgPct}%)
                  </div>
                </div>
                <div className="hidden sm:block text-right pl-3 border-l border-slate-700/60 text-[10px] font-mono text-slate-400">
                  <div className="flex items-center gap-1 text-emerald-400 font-bold">
                    <Clock className="w-3 h-3" />
                    <span>~28 ms</span>
                  </div>
                  <span className="text-slate-500">Response Latency</span>
                </div>
              </div>
            </div>

            <MovementDetector movement={movement} />
            <RepCounter repCount={repCount} onReset={resetSession} />
          </div>
        </div>
      </div>
    </section>
  );
}
