/**
 * components/patient/PatientPastSessions.jsx
 *
 * Dedicated view showing past rehabilitation session details when the patient
 * clicks "View Past Sessions" on entry or from the navigation bar.
 */

import { useState } from 'react';
import SectionTitle from '../common/SectionTitle';
import ClinicalReportModal from '../physio/ClinicalReportModal';
import {
  Usb,
  FileText,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Activity,
  Award,
  Target,
  Repeat,
} from 'lucide-react';

export default function PatientPastSessions({
  patient,
  records = [],
  isSerialConnected = false,
  isLight = false,
  onConnectESP32,
  onOpenDashboard,
}) {
  const [showReport, setShowReport] = useState(false);

  const totalSessions = records.length;
  const totalReps = records.reduce((s, r) => s + (r.repsCompleted || 0), 0);
  const avgAngle = totalSessions > 0
    ? Math.round(records.reduce((s, r) => s + (r.avgAngle || 0), 0) / totalSessions)
    : 0;
  const avgAccuracy = totalSessions > 0
    ? Math.round(records.reduce((s, r) => s + (r.accuracy || 0), 0) / totalSessions)
    : 0;

  return (
    <section id="past-sessions" className="py-16 min-h-[calc(100vh-140px)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionTitle
            title="PAST REHABILITATION SESSIONS"
            subtitle="Review previously recorded guided physiotherapy sessions, repetitions, bending angles, and target accuracy."
          />

          <div className="flex items-center gap-2.5 flex-wrap pb-6 sm:pb-10">
            <button
              onClick={onOpenDashboard}
              className="px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-all"
              style={{
                background: isLight ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.06)',
                border: isLight ? '1px solid rgba(148,163,184,0.4)' : '1px solid rgba(255,255,255,0.12)',
                color: isLight ? '#1E293B' : '#E2E8F0',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Open Live Dashboard</span>
            </button>

            {!isSerialConnected && (
              <button
                onClick={onConnectESP32}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
                style={{
                  background: '#2563EB',
                  color: '#FFFFFF',
                  boxShadow: '0 0 16px rgba(37,99,235,0.35)',
                }}
              >
                <Usb className="w-3.5 h-3.5" />
                <span>Connect ESP32 (USB)</span>
              </button>
            )}

            <button
              onClick={() => setShowReport(true)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
              style={{
                background: isLight ? 'rgba(16,185,129,0.12)' : 'rgba(52,211,153,0.14)',
                border: '1px solid rgba(52,211,153,0.4)',
                color: isLight ? '#047857' : '#6EE7B7',
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Printable Report</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div
            className="p-4 rounded-xl surface"
            style={{ background: '#0F1E30', border: '1px solid #26354A' }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Sessions</span>
              <Activity className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-display font-700 text-white">{totalSessions}</div>
          </div>

          <div
            className="p-4 rounded-xl surface"
            style={{ background: '#0F1E30', border: '1px solid #26354A' }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Total Reps</span>
              <Repeat className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-display font-700 text-white">{totalReps}</div>
          </div>

          <div
            className="p-4 rounded-xl surface"
            style={{ background: '#0F1E30', border: '1px solid #26354A' }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Avg Bend Angle</span>
              <Target className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-display font-700 text-blue-400">
              {totalSessions > 0 ? `${avgAngle}°` : '—'}
            </div>
          </div>

          <div
            className="p-4 rounded-xl surface"
            style={{ background: '#0F1E30', border: '1px solid #26354A' }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Target Accuracy</span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-display font-700 text-emerald-400">
              {totalSessions > 0 ? `${avgAccuracy}%` : '—'}
            </div>
          </div>
        </div>

        {/* Past Session Table Card */}
        <div
          className="p-6 rounded-xl space-y-4 surface"
          style={{ background: '#0F1E30', border: '1px solid #26354A' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-display font-600 text-white">
              Recorded Guided Session History
            </h3>
            <span className="text-xs font-mono text-slate-400">
              Profile: {patient.name} ({patient.id}) · {patient.therapist}
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#1E3048]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#08111F] text-slate-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="px-3.5 py-3">Date &amp; Time</th>
                  <th className="px-3.5 py-3">Exercise</th>
                  <th className="px-3.5 py-3 text-center">Hold</th>
                  <th className="px-3.5 py-3 text-center">Reps</th>
                  <th className="px-3.5 py-3 text-center">Avg / Target Angle</th>
                  <th className="px-3.5 py-3 text-center">Accuracy</th>
                  <th className="px-3.5 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3048]">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400 space-y-2">
                      <p className="text-sm font-medium text-white">No past sessions recorded yet.</p>
                      <p className="text-xs text-slate-400">
                        Connect your ESP32 glove and complete a Guided Ghost-Hand exercise to automatically log session metrics here.
                      </p>
                    </td>
                  </tr>
                ) : (
                  records.map(rec => (
                    <tr key={rec.id} className="hover:bg-[#152440]/40 transition-colors">
                      <td className="px-3.5 py-3 text-slate-300 whitespace-nowrap">
                        <div className="font-medium">{rec.date}</div>
                        <div className="text-[10px] text-slate-500">{rec.time}</div>
                      </td>
                      <td className="px-3.5 py-3 text-white font-medium">{rec.exercise}</td>
                      <td className="px-3.5 py-3 text-center font-mono text-slate-300">
                        {rec.holdSeconds || 3}s
                      </td>
                      <td className="px-3.5 py-3 text-center font-mono text-slate-200">
                        {rec.repsCompleted}/{rec.repsTarget}
                      </td>
                      <td className="px-3.5 py-3 text-center font-mono text-blue-400">
                        {rec.avgAngle}° <span className="text-slate-500">/ {rec.targetAngle}°</span>
                      </td>
                      <td className="px-3.5 py-3 text-center font-mono font-semibold text-emerald-400">
                        {rec.accuracy}%
                      </td>
                      <td className="px-3.5 py-3 text-center">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono"
                          style={{
                            background: rec.status === 'Completed' ? 'rgba(52,211,153,0.15)' : 'rgba(251,191,36,0.15)',
                            color: rec.status === 'Completed' ? '#34D399' : '#FBBF24',
                          }}
                        >
                          {rec.status === 'Completed' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showReport && (
        <ClinicalReportModal
          patient={patient}
          records={records}
          onClose={() => setShowReport(false)}
        />
      )}
    </section>
  );
}
