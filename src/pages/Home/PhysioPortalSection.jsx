/**
 * pages/Home/PhysioPortalSection.jsx — DEXTER dark theme
 *
 * Physio Portal for:
 *   1. Managing patient records (select / add patient)
 *   2. Prescribing personalized exercises (finger/movement, target angle, reps, hold duration)
 *   3. Viewing automatic progress tracking records
 *   4. Generating a printable Clinical Progress Report
 */

import { useState } from 'react';
import SectionTitle from '../../components/common/SectionTitle';
import ClinicalReportModal from '../../components/physio/ClinicalReportModal';
import { PRESCRIPTION_TARGETS } from '../../hooks/useGuidedPhysio';
import {
  Stethoscope,
  Send,
  FileText,
  CheckCircle2,
  Clock,
  Sliders,
  Award,
} from 'lucide-react';

export default function PhysioPortalSection({ guidedPhysio, isLight = false }) {
  const {
    selectedPatient,
    patientRecords,
    prescription,
    setPrescription,
    activeTargetConfig,
  } = guidedPhysio;

  const [savedNotice, setSavedNotice] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const handleSavePrescription = () => {
    setPrescription(p => ({ ...p }));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  return (
    <section id="physio-portal" className="py-16 min-h-[calc(100vh-140px)]" style={{ background: '#0C1828' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionTitle
          title="PHYSIOTHERAPIST PORTAL"
          subtitle="Assign exercise prescriptions, configure target bending angles & holds, and review patient session reports."
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Generic Record & Exercise Prescription (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Single Doctor / Patient Profile Card (No Personal Details) */}
            <div
              className="p-6 rounded-xl space-y-4"
              style={{ background: '#0F1E30', border: '1px solid #26354A' }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Stethoscope className={`w-4 h-4 ${isLight ? 'text-violet-600' : 'text-violet-400'}`} />
                  <span className={`label-mono text-xs tracking-wider uppercase ${isLight ? '!text-violet-700' : 'text-violet-300'}`}>
                    Assigned Profile
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                    isLight ? 'bg-blue-100 text-blue-700' : 'bg-blue-500/15 text-blue-300'
                  }`}
                >
                  {selectedPatient.id}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-[#08111F] border border-[#1E3048]">
                  <p className="text-[10px] font-mono text-slate-400 uppercase">Patient</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{selectedPatient.name}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#08111F] border border-[#1E3048]">
                  <p className="text-[10px] font-mono text-slate-400 uppercase">Clinician</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{selectedPatient.therapist}</p>
                </div>
              </div>
            </div>

            {/* Personalized Exercise Prescription Card */}
            <div
              className="p-6 rounded-xl space-y-4"
              style={{ background: '#0F1E30', border: '1px solid #26354A' }}
            >
              <div className="flex items-center gap-2">
                <Sliders className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
                <span className={`label-mono text-xs tracking-wider uppercase ${isLight ? '!text-blue-700' : 'text-cyan-300'}`}>
                  Exercise Prescription
                </span>
              </div>

              {/* Finger / Movement */}
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1.5">
                  FINGER / MOVEMENT TO EXERCISE
                </label>
                <select
                  value={prescription.targetId}
                  onChange={e => setPrescription(p => ({ ...p, targetId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg text-xs text-white bg-[#08111F] border border-[#2A3F58] focus:outline-none focus:border-cyan-400"
                >
                  {PRESCRIPTION_TARGETS.map(t => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>

              {/* Target Bending Angle */}
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-slate-400">TARGET BENDING ANGLE</span>
                  <span className={`font-bold ${isLight ? 'text-blue-700' : 'text-cyan-300'}`}>
                    {prescription.targetAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={prescription.targetAngle}
                  onChange={e => setPrescription(p => ({ ...p, targetAngle: Number(e.target.value) }))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                  <span>20° (Mild)</span>
                  <span>55° (Moderate)</span>
                  <span>90° (Full)</span>
                </div>
              </div>

              {/* Reps & Hold Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1.5">
                    REQUIRED REPS
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={prescription.repsTarget}
                    onChange={e => setPrescription(p => ({ ...p, repsTarget: Math.max(1, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 rounded-lg text-xs text-white bg-[#08111F] border border-[#2A3F58] font-mono focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1.5">
                    HOLD DURATION (SEC)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={prescription.holdSeconds}
                    onChange={e => setPrescription(p => ({ ...p, holdSeconds: Math.max(1, Number(e.target.value)) }))}
                    className="w-full px-3 py-2 rounded-lg text-xs text-white bg-[#08111F] border border-[#2A3F58] font-mono focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <button
                onClick={handleSavePrescription}
                className="w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                style={{
                  background: 'linear-gradient(90deg, #06B6D4, #3B82F6)',
                  color: '#FFFFFF',
                  boxShadow: '0 0 18px rgba(34,211,238,0.28)',
                }}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Assign Prescription to Patient Ghost Hand</span>
              </button>

              {savedNotice && (
                <div
                  className="px-3 py-2 rounded-lg flex items-center gap-2 text-xs font-medium"
                  style={{
                    background: isLight ? 'rgba(16,185,129,0.12)' : 'rgba(52,211,153,0.12)',
                    border: '1px solid rgba(52,211,153,0.4)',
                    color: isLight ? '#047857' : '#6EE7B7',
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>
                    Saved: {activeTargetConfig.label} ({prescription.targetAngle}°, {prescription.repsTarget} reps).
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Automatic Progress Tracking & Report (7 cols) */}
          <div
            className="lg:col-span-7 p-6 rounded-xl space-y-5"
            style={{ background: '#0F1E30', border: '1px solid #26354A' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <span className="label-mono text-xs text-emerald-300 tracking-wider uppercase">
                  Automatic Progress Tracking — {selectedPatient.name}
                </span>
              </div>
              <button
                onClick={() => setShowReport(true)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                style={{
                  background: 'rgba(52,211,153,0.14)',
                  border: '1px solid rgba(52,211,153,0.4)',
                  color: '#6EE7B7',
                }}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Printable Clinical Report</span>
              </button>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-[#08111F] border border-[#1E3048]">
                <p className="text-[10px] font-mono text-slate-400 uppercase">Sessions Logged</p>
                <p className="text-xl font-display font-700 text-white mt-1">{patientRecords.length}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#08111F] border border-[#1E3048]">
                <p className="text-[10px] font-mono text-slate-400 uppercase">Avg Bend Angle</p>
                <p className="text-xl font-display font-700 text-cyan-400 mt-1">
                  {patientRecords.length > 0
                    ? `${Math.round(patientRecords.reduce((s, r) => s + r.avgAngle, 0) / patientRecords.length)}°`
                    : '—'}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#08111F] border border-[#1E3048]">
                <p className="text-[10px] font-mono text-slate-400 uppercase">Target Accuracy</p>
                <p className="text-xl font-display font-700 text-emerald-400 mt-1">
                  {patientRecords.length > 0
                    ? `${Math.round(patientRecords.reduce((s, r) => s + r.accuracy, 0) / patientRecords.length)}%`
                    : '—'}
                </p>
              </div>
            </div>

            {/* Records Table */}
            <div className="overflow-x-auto rounded-lg border border-[#1E3048]">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#08111F] text-slate-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Exercise</th>
                    <th className="px-3 py-2.5 text-center">Reps</th>
                    <th className="px-3 py-2.5 text-center">Avg Angle</th>
                    <th className="px-3 py-2.5 text-center">Accuracy</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3048]">
                  {patientRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No guided sessions recorded yet. Start a Guided Exercise to auto-log progress.
                      </td>
                    </tr>
                  ) : (
                    patientRecords.map(rec => (
                      <tr key={rec.id} className="hover:bg-[#152440]/50 transition-colors">
                        <td className="px-3 py-2.5 text-slate-300 whitespace-nowrap">
                          <div>{rec.date}</div>
                          <div className="text-[10px] text-slate-500">{rec.time}</div>
                        </td>
                        <td className="px-3 py-2.5 text-white font-medium">{rec.exercise}</td>
                        <td className="px-3 py-2.5 text-center font-mono text-slate-200">
                          {rec.repsCompleted}/{rec.repsTarget}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-cyan-300">
                          {rec.avgAngle}° <span className="text-slate-500">/ {rec.targetAngle}°</span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono font-semibold text-emerald-300">
                          {rec.accuracy}%
                        </td>
                        <td className="px-3 py-2.5 text-center">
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
      </div>

      {/* Printable Clinical Progress Report Modal */}
      {showReport && (
        <ClinicalReportModal
          patient={selectedPatient}
          records={patientRecords}
          onClose={() => setShowReport(false)}
        />
      )}
    </section>
  );
}
