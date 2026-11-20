/**
 * components/physio/PhysioLoginModal.jsx
 *
 * Professional authentication modal for Physiotherapists & Clinicians.
 * Includes credentials form and a convenient 1-Click Demo Login button for evaluators.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Stethoscope, ShieldCheck, Lock, Mail, X, ArrowRight, UserCheck } from 'lucide-react';

export default function PhysioLoginModal({ isOpen, onClose, onLoginSuccess }) {
  const [email, setEmail] = useState('dr.jenkins@neurorehab.med');
  const [password, setPassword] = useState('physio123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess({
        name: 'Dr. Sarah Jenkins, MPT',
        title: 'Senior Neuro-Rehabilitation Specialist',
        license: 'PT-REG-84920',
        clinic: 'Apex Center for Neuro-Motor Recovery',
        email,
      });
      onClose();
    }, 400);
  };

  const handleQuickLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess({
        name: 'Dr. Sarah Jenkins, MPT',
        title: 'Senior Neuro-Rehabilitation Specialist',
        license: 'PT-REG-84920',
        clinic: 'Apex Center for Neuro-Motor Recovery',
        email: 'dr.jenkins@neurorehab.med',
      });
      onClose();
    }, 300);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-md overflow-hidden rounded-2xl p-6 sm:p-8"
          style={{
            background: 'linear-gradient(145deg, #0C192C 0%, #08111F 100%)',
            border: '1px solid #2A3F58',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7), 0 0 30px rgba(59, 130, 246, 0.15)',
          }}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{
                background: 'rgba(59, 130, 246, 0.15)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
              }}
            >
              <Stethoscope className="w-6 h-6 text-electric-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="label-mono text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  CLINICIAN PORTAL
                </span>
                <span className="flex items-center text-xs text-slate-400 gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> Secure
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">Physiotherapist Sign In</h2>
            </div>
          </div>

          <p className="text-xs text-slate-300 mb-6 leading-relaxed">
            Monitor real-time patient Range of Motion (ROM), review joint angle progression, and adjust glove exercise prescriptions.
          </p>

          {/* Quick 1-Click Evaluator Login */}
          <button
            type="button"
            onClick={handleQuickLogin}
            disabled={isLoading}
            className="w-full mb-5 flex items-center justify-between p-3.5 rounded-xl text-left transition-all duration-200 group"
            style={{
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.35)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-electric-500/20 border border-electric-400/40 flex items-center justify-center text-electric-300">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white group-hover:text-electric-300 transition-colors">
                  ⚡ 1-Click Doctor Quick Access
                </p>
                <p className="text-[11px] text-slate-400">
                  Log in instantly as Dr. Sarah Jenkins (MPT)
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-electric-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <div className="relative flex py-2 items-center mb-5">
            <div className="flex-grow border-t border-slate-700/60"></div>
            <span className="flex-shrink mx-3 text-[11px] text-slate-500 uppercase tracking-wider font-mono">
              or enter credentials
            </span>
            <div className="flex-grow border-t border-slate-700/60"></div>
          </div>

          {error && (
            <div className="mb-4 p-2.5 rounded-lg text-xs bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Hospital / Provider Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg text-white bg-slate-900/80 border border-slate-700 focus:outline-none focus:border-electric-400 focus:ring-1 focus:ring-electric-400 transition-all"
                  placeholder="physio@hospital.med"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Staff Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg text-white bg-slate-900/80 border border-slate-700 focus:outline-none focus:border-electric-400 focus:ring-1 focus:ring-electric-400 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-white transition-all duration-200 mt-2"
              style={{
                background: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
                boxShadow: '0 4px 15px rgba(37, 99, 235, 0.35)',
              }}
            >
              {isLoading ? 'Verifying Credentials...' : 'Sign In to Clinical Portal'}
            </button>
          </form>

          {/* Footer note */}
          <p className="text-[11px] text-center text-slate-500 mt-5">
            HIPAA-compliant protocol demonstration • DEXTER Tele-Rehabilitation Suite
          </p>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
