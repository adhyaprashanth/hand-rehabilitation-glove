/**
 * components/patient/PatientEntryModal.jsx
 *
 * Prompt shown immediately upon entering Patient view when ESP32 is not yet connected.
 * Offers two clear actions:
 *   1. Connect ESP32 (USB) -> opens regular Patient dashboard once connected
 *   2. View Past Sessions  -> opens recorded past session details
 */

import { useState } from 'react';
import { Usb, History, ArrowLeft, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

export default function PatientEntryModal({
  isLight = false,
  isWebSerialSupported = true,
  onConnectESP32,
  onViewPastSessions,
  onContinueDashboard,
  onBackHome,
}) {
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');

  const handleConnectClick = async () => {
    setConnectError('');
    if (!isWebSerialSupported) {
      setConnectError('WebSerial is not supported in this browser. Please use Chrome or Edge on desktop.');
      return;
    }
    setConnecting(true);
    try {
      await onConnectESP32?.();
    } catch (err) {
      if (err && err.name !== 'NotFoundError') {
        setConnectError(err.message || 'Could not open ESP32 serial connection.');
      }
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div
        className="w-full max-w-lg rounded-2xl p-7 sm:p-8 shadow-2xl space-y-6 transition-all"
        style={{
          background: isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(22, 24, 30, 0.96)',
          border: isLight ? '1px solid rgba(148, 163, 184, 0.35)' : '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: isLight
            ? '0 20px 50px rgba(30, 58, 138, 0.12)'
            : '0 24px 60px rgba(0, 0, 0, 0.65)',
        }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider"
            style={{
              background: isLight ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.15)',
              color: isLight ? '#1D4ED8' : '#93C5FD',
              border: isLight ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid rgba(96, 165, 250, 0.3)',
            }}
          >
            Patient Session Setup
          </span>

          <button
            onClick={onBackHome}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors ${
              isLight
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
        </div>

        {/* Title & Copy */}
        <div className="space-y-2">
          <h2
            className={`text-2xl font-display font-700 tracking-tight ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            Connect ESP32 Glove
          </h2>
          <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Plug your DEXTER rehabilitation glove into USB to start live hand tracking and guided
            Ghost-Hand therapy, or review your recorded past sessions.
          </p>
        </div>

        {connectError && (
          <div
            className="p-3 rounded-xl flex items-start gap-2.5 text-xs"
            style={{
              background: isLight ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: isLight ? '#B91C1C' : '#FCA5A5',
            }}
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{connectError}</span>
          </div>
        )}

        {/* Primary Action Cards */}
        <div className="space-y-3">
          {/* Option 1: Connect ESP32 */}
          <button
            onClick={handleConnectClick}
            disabled={connecting}
            className="w-full p-4 rounded-xl flex items-center justify-between gap-4 text-left transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70"
            style={{
              background: 'linear-gradient(90deg, #2563EB, #0EA5E9)',
              color: '#FFFFFF',
              boxShadow: '0 8px 24px rgba(37, 99, 235, 0.28)',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                {connecting ? (
                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                ) : (
                  <Usb className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <div className="font-display font-600 text-sm text-white">
                  {connecting ? 'Connecting to ESP32...' : 'Connect ESP32 (USB)'}
                </div>
                <div className="text-xs text-blue-100 mt-0.5">
                  Select serial port &amp; launch regular live therapy dashboard
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-white/90 flex-shrink-0" />
          </button>

          {/* Option 2: View Past Sessions */}
          <button
            onClick={onViewPastSessions}
            className="w-full p-4 rounded-xl flex items-center justify-between gap-4 text-left transition-all hover:scale-[1.01] active:scale-[0.99]"
            style={{
              background: isLight ? 'rgba(241, 245, 255, 0.9)' : 'rgba(255, 255, 255, 0.05)',
              border: isLight ? '1px solid rgba(148, 163, 184, 0.45)' : '1px solid rgba(255, 255, 255, 0.14)',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: isLight ? 'rgba(59, 130, 246, 0.12)' : 'rgba(59, 130, 246, 0.16)',
                  color: isLight ? '#2563EB' : '#60A5FA',
                }}
              >
                <History className="w-5 h-5" />
              </div>
              <div>
                <div className={`font-display font-600 text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  View Past Sessions
                </div>
                <div className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Inspect completed repetitions, angles, accuracy &amp; clinical report
                </div>
              </div>
            </div>
            <ArrowRight className={`w-4 h-4 flex-shrink-0 ${isLight ? 'text-slate-500' : 'text-slate-400'}`} />
          </button>
        </div>

        {/* Subtle footer link */}
        <div className="pt-2 border-t flex items-center justify-between text-xs"
          style={{ borderColor: isLight ? 'rgba(148,163,184,0.25)' : 'rgba(255,255,255,0.08)' }}
        >
          <span className={isLight ? 'text-slate-500' : 'text-slate-500'}>
            USB port closed in Arduino Serial Monitor before connecting
          </span>
          <button
            onClick={onContinueDashboard}
            className={`font-medium underline underline-offset-2 transition-colors ${
              isLight ? 'text-blue-600 hover:text-blue-800' : 'text-cyan-400 hover:text-cyan-300'
            }`}
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
