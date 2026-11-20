/**
 * components/physio/ClinicalReportModal.jsx
 *
 * Printable Clinical Rehabilitation Assessment & Progress Report.
 * Ready for printing or PDF export during student evaluations and viva.
 */

import { motion } from 'framer-motion';
import { X, Printer, CheckCircle, FileText } from 'lucide-react';

export default function ClinicalReportModal({ isOpen, onClose, patient, doctor }) {
  if (!isOpen || !patient) return null;

  const handlePrint = () => {
    window.print();
  };

  const reportDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Report Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-3xl bg-white text-slate-800 rounded-2xl shadow-2xl overflow-hidden z-10 my-8"
        style={{ maxHeight: '90vh', overflowY: 'auto' }}
      >
        {/* Modal Controls Bar (hidden during print) */}
        <div className="flex items-center justify-between px-6 py-3 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono tracking-wider">OFFICIAL CLINICAL REHABILITATION REPORT</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Medical Sheet */}
        <div className="p-8 sm:p-10 space-y-6 text-slate-800" id="clinical-report-content">
          {/* Clinic Header */}
          <div className="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl text-blue-900 tracking-tight">
                  APEX NEURO-REHABILITATION INSTITUTE
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Department of Physical Therapy & Biomechanical Restoration
              </p>
              <p className="text-[11px] text-slate-400 font-mono">
                DEXTER Smart Rehabilitation Glove Protocol v3.4
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-1 text-[11px] font-bold rounded bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                Status: {patient.status}
              </span>
              <p className="text-xs text-slate-500 mt-1">Date: {reportDate}</p>
            </div>
          </div>

          {/* Patient & Provider Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Patient Name</span>
              <span className="font-bold text-slate-900 text-sm">{patient.name}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Age / Sex</span>
              <span className="font-semibold text-slate-800">{patient.age} yrs • {patient.gender}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Affected Limb</span>
              <span className="font-semibold text-slate-800">{patient.affectedHand}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Attending PT</span>
              <span className="font-semibold text-blue-800">{doctor?.name || patient.therapist}</span>
            </div>
          </div>

          {/* Diagnosis */}
          <div className="p-3.5 rounded-lg bg-blue-50/60 border border-blue-100 text-xs">
            <span className="font-bold text-blue-900">Clinical Diagnosis: </span>
            <span className="text-slate-700">{patient.diagnosis} ({patient.rehabStage})</span>
          </div>

          {/* Biomechanical Metrics Table */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 font-mono flex items-center justify-between">
              <span>Quantitative Range of Motion (ROM) Assessment</span>
              <span className="text-[11px] font-normal text-slate-500 lowercase">units: degrees (°)</span>
            </h3>
            <table className="w-full text-xs text-left border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Finger Joint</th>
                  <th className="py-2.5 px-3">Baseline (Week 1)</th>
                  <th className="py-2.5 px-3">Current ({patient.currentWeek})</th>
                  <th className="py-2.5 px-3">Delta (Improvement)</th>
                  <th className="py-2.5 px-3">Target Norm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {patient.fingerROMBreakdown.map((row) => {
                  const delta = row.current - row.baseline;
                  return (
                    <tr key={row.finger} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold text-slate-900">{row.finger} (MCP/PIP)</td>
                      <td className="py-2 px-3 text-slate-500">{row.baseline}°</td>
                      <td className="py-2 px-3 font-bold text-blue-700">{row.current}°</td>
                      <td className="py-2 px-3 font-bold text-emerald-600">+{delta}°</td>
                      <td className="py-2 px-3 text-slate-400">{row.normal}°</td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                  <td className="py-2.5 px-3 text-slate-900">5-Finger Composite Average</td>
                  <td className="py-2.5 px-3 text-slate-600">{patient.baselineROM}°</td>
                  <td className="py-2.5 px-3 text-blue-800">{patient.currentROM}°</td>
                  <td className="py-2.5 px-3 text-emerald-700">+{patient.currentROM - patient.baselineROM}°</td>
                  <td className="py-2.5 px-3 text-slate-600">{patient.targetROM}°</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Adherence & Functional Recovery Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Session Adherence</span>
              <span className="text-lg font-bold text-slate-800">{patient.complianceRate}%</span>
              <p className="text-[11px] text-slate-500 mt-0.5">{patient.sessionsCompleted} of {patient.totalSessionsPrescribed} completed</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Recruitment Latency</span>
              <span className="text-lg font-bold text-slate-800">{patient.responseLatencyMs} ms</span>
              <p className="text-[11px] text-emerald-600 mt-0.5">Normal motor response</p>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Functional Goal</span>
              <span className="text-lg font-bold text-emerald-600">87% Achieved</span>
              <p className="text-[11px] text-slate-500 mt-0.5">Ready for next protocol</p>
            </div>
          </div>

          {/* Attending Therapist Evaluation & Notes */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2 text-xs">
            <h4 className="font-bold text-slate-900 uppercase font-mono text-[11px]">
              Therapist Clinical Assessment & Recommendation
            </h4>
            {patient.clinicalNotes.map((note) => (
              <div key={note.id} className="text-slate-600">
                <span className="font-semibold text-slate-700">[{note.date}]: </span>
                {note.note}
              </div>
            ))}
          </div>

          {/* Prescribed Active Routines */}
          <div className="text-xs">
            <h4 className="font-bold text-slate-900 uppercase font-mono text-[11px] mb-2">
              Current Glove Prescriptions
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {patient.prescriptions.map((rx) => (
                <div key={rx.id} className="flex items-center justify-between p-2 rounded border border-slate-200 bg-white">
                  <span className="font-medium text-slate-800">{rx.name}</span>
                  <span className="text-slate-500 text-[11px]">
                    {rx.targetReps} reps • {rx.targetAngleDeg}° • {rx.setsPerDay}x daily
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Signature Block */}
          <div className="pt-6 border-t border-slate-200 flex justify-between items-end text-xs">
            <div>
              <p className="text-[11px] text-slate-400">Electronically verified via DEXTER Smart Glove System</p>
              <p className="text-[10px] text-slate-400 font-mono">Report ID: RPT-{patient.id}-{Date.now().toString().slice(-6)}</p>
            </div>
            <div className="text-right">
              <div className="font-serif italic text-base text-slate-800 tracking-wide mb-1">
                {doctor?.name || patient.therapist}
              </div>
              <div className="w-44 border-b border-slate-400 ml-auto mb-1" />
              <p className="font-semibold text-slate-700">{doctor?.name || patient.therapist}</p>
              <p className="text-[10px] text-slate-500">Board Certified Physical Therapist</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
