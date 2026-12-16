/**
 * components/physio/ClinicalReportModal.jsx
 *
 * Printable Clinical Progress Report for the selected patient.
 * Uses @media print styling so clicking "Print / Save PDF" prints a clean,
 * formal clinical report without dark-theme background clutter.
 */

import { X, Printer, FileText } from 'lucide-react';

export default function ClinicalReportModal({ patient, records = [], onClose }) {
  if (!patient) return null;

  const totalSessions = records.length;
  const totalReps = records.reduce((sum, r) => sum + (r.repsCompleted || 0), 0);
  const avgAccuracy = totalSessions > 0
    ? Math.round(records.reduce((sum, r) => sum + (r.accuracy || 0), 0) / totalSessions)
    : 0;
  const avgAngle = totalSessions > 0
    ? Math.round(records.reduce((sum, r) => sum + (r.avgAngle || 0), 0) / totalSessions)
    : 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 modal-backdrop print:static print:p-0 print:bg-white">
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl print:max-h-none print:shadow-none print:rounded-none"
        id="printable-clinical-report"
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl print:hidden">
          <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Clinical Progress Report Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                DEXTER — Hand Rehabilitation Clinical Progress Report
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Wearable IoT-Based Hand Rehabilitation Glove with Closed-Loop Guided Physiotherapy
              </p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p>Generated: {new Date().toLocaleDateString()}</p>
              <p>Patient ID: <span className="font-mono font-semibold text-slate-900">{patient.id}</span></p>
            </div>
          </div>

          {/* Patient & Clinician Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <div>
              <p className="text-slate-500 uppercase font-semibold text-[10px]">Patient Profile</p>
              <p className="font-semibold text-slate-900 mt-0.5">{patient.name}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase font-semibold text-[10px]">Profile ID</p>
              <p className="font-semibold font-mono text-slate-900 mt-0.5">{patient.id}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase font-semibold text-[10px]">Attending Clinician</p>
              <p className="font-semibold text-slate-900 mt-0.5">{patient.therapist}</p>
            </div>
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 text-center">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Total Sessions</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{totalSessions}</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 text-center">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Total Reps</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{totalReps}</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 text-center">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Avg Bend Angle</p>
              <p className="text-xl font-bold text-blue-700 mt-1">{avgAngle}°</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 text-center">
              <p className="text-[10px] uppercase text-slate-500 font-semibold">Target Accuracy</p>
              <p className="text-xl font-bold text-emerald-700 mt-1">{avgAccuracy}%</p>
            </div>
          </div>

          {/* Session History Table */}
          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-2">Guided Exercise Session History</h3>
            {records.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-4 border border-dashed border-slate-300 rounded-lg text-center">
                No guided exercise sessions recorded yet for this patient.
              </p>
            ) : (
              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    <th className="p-2 border border-slate-300">Date & Time</th>
                    <th className="p-2 border border-slate-300">Prescribed Exercise</th>
                    <th className="p-2 border border-slate-300 text-center">Reps</th>
                    <th className="p-2 border border-slate-300 text-center">Avg Angle</th>
                    <th className="p-2 border border-slate-300 text-center">Accuracy</th>
                    <th className="p-2 border border-slate-300 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(rec => (
                    <tr key={rec.id} className="border-b border-slate-200">
                      <td className="p-2 border border-slate-300">
                        {rec.date} <span className="text-slate-500">{rec.time}</span>
                      </td>
                      <td className="p-2 border border-slate-300 font-medium">{rec.exercise}</td>
                      <td className="p-2 border border-slate-300 text-center font-mono">
                        {rec.repsCompleted}/{rec.repsTarget}
                      </td>
                      <td className="p-2 border border-slate-300 text-center font-mono">
                        {rec.avgAngle}° / {rec.targetAngle}°
                      </td>
                      <td className="p-2 border border-slate-300 text-center font-mono font-semibold">
                        {rec.accuracy}%
                      </td>
                      <td className="p-2 border border-slate-300 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            rec.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Sign-off */}
          <div className="pt-6 border-t border-slate-200 flex justify-between items-end text-xs text-slate-600">
            <div>
              <p>System: DEXTER Closed-Loop IoT Rehabilitation Platform</p>
              <p>Note: Angles measured via 5-channel flex sensor array & ESP32 telemetry.</p>
            </div>
            <div className="text-right">
              <div className="w-44 border-b border-slate-400 mb-1" />
              <p className="font-semibold text-slate-800">{patient.therapist}</p>
              <p className="text-[10px]">Physiotherapist Signature</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
