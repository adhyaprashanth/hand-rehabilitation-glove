/**
 * App.jsx
 *
 * Root application component.
 *
 * ARCHITECTURE:
 *   - useSensorData() is the single data source for all sensor state.
 *   - Supports USB WebSerial connection directly to ESP32 hardware!
 *   - When connected via USB, real hardware streams live to all UI sections.
 *   - Dual View Mode:
 *       1. Patient Showcase View: Interactive 3D/SVG hand, live graphs, exercise videos, calibration.
 *       2. Physiotherapist Portal: Patient roster, live glove telemetry observer, recovery curves (ROM °),
 *          prescriptions, clinical notes, and medical report generator.
 */

import { useState } from 'react';
import Navbar from './components/layout/Navbar';
import HeroSection from './pages/Home/HeroSection';
import LiveHandSection from './pages/Home/LiveHandSection';
import SensorReadingsSection from './pages/Home/SensorReadingsSection';
import GraphSection from './pages/Home/GraphSection';
import ExercisesSection from './pages/Home/ExercisesSection';
import HowItWorksSection from './pages/Home/HowItWorksSection';
import CalibrationSection from './pages/Home/CalibrationSection';
import Footer from './components/layout/Footer';

import PhysioPortal from './pages/PhysioPortal/PhysioPortal';
import PhysioLoginModal from './components/physio/PhysioLoginModal';
import { Stethoscope, ArrowRight } from 'lucide-react';

import { useSensorData } from './hooks/useSensorData';

export default function App() {
  const [currentView, setCurrentView] = useState('patient'); // 'patient' | 'physio'
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [physioUser, setPhysioUser] = useState(null);

  // ── Single data source for the entire app ────────────────────────────────
  const {
    fingers,
    movement,
    repCount,
    systemStatus,
    history,
    isDemoMode,
    isSerialConnected,
    isWebSerialSupported,
    packetCount,
    calibration,
    calibratedStatus,
    calibrateFingerFlat,
    calibrateFingerBent,
    calibrateAllFlat,
    calibrateAllBent,
    resetCalibration,
    connectESP32,
    disconnectESP32,
    resetSession,
  } = useSensorData();

  const handlePhysioLoginSuccess = (user) => {
    setPhysioUser(user);
    setCurrentView('physio');
  };

  const handlePhysioLogout = () => {
    setPhysioUser(null);
    setCurrentView('patient');
  };

  const handleOpenPhysioPortal = () => {
    if (!physioUser) {
      setIsLoginModalOpen(true);
    } else {
      setCurrentView('physio');
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#08111F' }}>
      {/* ── CONDITIONAL VIEW ROUTING ── */}
      {currentView === 'physio' ? (
        <PhysioPortal
          doctor={physioUser}
          onLogout={handlePhysioLogout}
          onSwitchToPatientView={() => setCurrentView('patient')}
          liveGloveData={{
            fingers,
            movement,
            repCount,
            isSerialConnected,
            isWebSerialSupported,
            packetCount,
          }}
          onConnectESP32={connectESP32}
          onDisconnectESP32={disconnectESP32}
        />
      ) : (
        <>
          {/* Universal Navigation Bar for Patient / Demo View */}
          <Navbar
            isSerialConnected={isSerialConnected}
            isWebSerialSupported={isWebSerialSupported}
            onConnectESP32={connectESP32}
            onDisconnectESP32={disconnectESP32}
            currentView={currentView}
            onSwitchView={setCurrentView}
            physioUser={physioUser}
            onOpenPhysioModal={handleOpenPhysioPortal}
          />
          {/* Hero */}
          <HeroSection />

          {/* Clinician Quick Access Banner for Evaluators */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 mb-12 relative z-20">
            <div
              onClick={handleOpenPhysioPortal}
              className="p-4 sm:p-5 rounded-2xl border cursor-pointer group transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.12) 0%, rgba(59, 130, 246, 0.12) 100%)',
                borderColor: 'rgba(168, 85, 247, 0.35)',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
              }}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background: 'rgba(168, 85, 247, 0.2)',
                    border: '1px solid rgba(168, 85, 247, 0.4)',
                  }}
                >
                  <Stethoscope className="w-5 h-5 text-purple-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white tracking-wide uppercase font-mono">
                      Physiotherapist Clinical Portal Available
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono">
                      CLINICIAN SUITE
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Click to access patient roster, recovery curves (ROM °), 5-finger composite metrics, and medical prescriptions.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-purple-300 group-hover:text-white transition-colors">
                <span>Enter Physio Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </div>
          </div>

          {/* Live hand + movement + rep counter */}
          <LiveHandSection
            fingers={fingers}
            movement={movement}
            repCount={repCount}
            resetSession={resetSession}
            isSerialConnected={isSerialConnected}
            isWebSerialSupported={isWebSerialSupported}
            packetCount={packetCount}
            onConnectESP32={connectESP32}
            onDisconnectESP32={disconnectESP32}
          />

          {/* Individual finger sensor cards */}
          <SensorReadingsSection fingers={fingers} />

          {/* Live activity graph */}
          <GraphSection history={history} />

          {/* Exercise demonstrations */}
          <ExercisesSection />

          {/* How it works flow */}
          <HowItWorksSection />

          {/* Calibration + system status */}
          <CalibrationSection
            systemStatus={systemStatus}
            fingers={fingers}
            calibration={calibration}
            calibratedStatus={calibratedStatus}
            onCalibrateFingerFlat={calibrateFingerFlat}
            onCalibrateFingerBent={calibrateFingerBent}
            onCalibrateAllFlat={calibrateAllFlat}
            onCalibrateAllBent={calibrateAllBent}
            onResetCalibration={resetCalibration}
            isSerialConnected={isSerialConnected}
          />

          <Footer />
        </>
      )}

      {/* Physiotherapist Login Modal */}
      <PhysioLoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handlePhysioLoginSuccess}
      />
    </div>
  );
}
