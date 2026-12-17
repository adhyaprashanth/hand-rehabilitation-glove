/**
 * App.jsx
 *
 * Root application component.
 *
 * ARCHITECTURE:
 *   - useSensorData() is the single data source for all ESP32 sensor telemetry.
 *   - Home landing view presents role selection (Patient / Physiotherapist) and theme switcher.
 *   - Entering Patient prompts to Connect ESP32 (auto-opening the Patient dashboard once
 *     connected) or View Past Sessions. Patient view renders Live Hand + separate 50/50
 *     Ghost-Hand Guided Therapy + telemetry charts/calibration (without Physio Portal).
 *   - Entering Physiotherapist opens the standalone Physio Portal separately.
 */

import { useEffect, useState } from 'react';
import Navbar from './components/layout/Navbar';
import PatientEntryModal from './components/patient/PatientEntryModal';
import PatientPastSessions from './components/patient/PatientPastSessions';
import LiveHandSection from './pages/Home/LiveHandSection';
import GhostHandSection from './pages/Home/GhostHandSection';
import PhysioPortalSection from './pages/Home/PhysioPortalSection';
import GraphSection from './pages/Home/GraphSection';
import CalibrationSection from './pages/Home/CalibrationSection';
import Footer from './components/layout/Footer';
import PhysioVoiceAssistant from './components/assistant/PhysioVoiceAssistant';
import OrbitDeliveryHero from '@/components/ui/orbit-delivery-hero';
import KineticGrid from '@/components/ui/kinetic-grid';

import { useSensorData } from './hooks/useSensorData';
import { useGuidedPhysio } from './hooks/useGuidedPhysio';

export default function App() {
  const {
    fingers,
    movement,
    repCount,
    systemStatus,
    history,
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

  const guidedPhysio = useGuidedPhysio(fingers);
  const [userRole, setUserRole] = useState(null); // null = intro page, 'patient' | 'physio'
  const [patientView, setPatientView] = useState('prompt'); // 'prompt' | 'dashboard' | 'past-sessions'
  const [themeMode, setThemeMode] = useState('dark'); // 'dark' | 'light'

  const toggleTheme = () => setThemeMode(m => (m === 'dark' ? 'light' : 'dark'));

  // Automatically close the ESP32 entry prompt and open regular Patient dashboard once connected
  useEffect(() => {
    if (userRole === 'patient' && patientView === 'prompt' && isSerialConnected) {
      setPatientView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [userRole, patientView, isSerialConnected]);

  const handleLoginPatient = () => {
    setUserRole('patient');
    setPatientView(isSerialConnected ? 'dashboard' : 'prompt');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleLoginPhysio = () => {
    setUserRole('physio');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNavigatePatientSection = (href) => {
    if (userRole === 'patient' && patientView !== 'dashboard') {
      setPatientView('dashboard');
      setTimeout(() => {
        const el = document.querySelector(href);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  if (!userRole) {
    return (
      <KineticGrid globalColor={themeMode === 'light' ? 'light' : 'default'}>
        <OrbitDeliveryHero
          theme={themeMode}
          assetBaseUrl=""
          onLoginPatient={handleLoginPatient}
          onLoginPhysio={handleLoginPhysio}
          onToggleTheme={toggleTheme}
        />
      </KineticGrid>
    );
  }

  const isLight = themeMode === 'light';

  return (
    <div
      className={`min-h-screen pt-16 flex flex-col justify-between ${isLight ? 'patient-light' : 'home-dark'}`}
      style={{
        background: isLight
          ? 'linear-gradient(180deg, #DDE6FF 0%, #EDF2FF 22%, #F7FAFF 46%, #FFFFFF 75%, #FFFFFF 100%)'
          : '#161618',
      }}
    >
      <Navbar
        isSerialConnected={isSerialConnected}
        isWebSerialSupported={isWebSerialSupported}
        onConnectESP32={connectESP32}
        onDisconnectESP32={disconnectESP32}
        onBackHome={() => setUserRole(null)}
        themeMode={themeMode}
        onToggleTheme={toggleTheme}
        userRole={userRole}
        onViewPastSessions={() => {
          setPatientView('past-sessions');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateSection={handleNavigatePatientSection}
      />

      <main className="flex-1">
        {userRole === 'physio' ? (
          /* Standalone Physiotherapist Portal (separate from Patient page) */
          <PhysioPortalSection guidedPhysio={guidedPhysio} isLight={isLight} />
        ) : patientView === 'prompt' ? (
          /* Patient Entry Prompt: Connect ESP32 or View Past Sessions */
          <PatientEntryModal
            isLight={isLight}
            isWebSerialSupported={isWebSerialSupported}
            onConnectESP32={connectESP32}
            onViewPastSessions={() => {
              setPatientView('past-sessions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onContinueDashboard={() => {
              setPatientView('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackHome={() => setUserRole(null)}
          />
        ) : patientView === 'past-sessions' ? (
          /* Patient Past Sessions View */
          <PatientPastSessions
            patient={guidedPhysio.selectedPatient}
            records={guidedPhysio.patientRecords}
            isSerialConnected={isSerialConnected}
            isLight={isLight}
            onConnectESP32={connectESP32}
            onOpenDashboard={() => {
              setPatientView('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          /* Regular Patient Dashboard */
          <>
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
              isLight={isLight}
            />

            {/* Inline Dexter AI Voice & Text Guide */}
            <PhysioVoiceAssistant
              guidedPhysio={guidedPhysio}
              fingers={fingers}
              isSerialConnected={isSerialConnected}
              isLight={isLight}
            />

            {/* Separate 50/50 Guided Ghost-Hand Exercise Section */}
            <GhostHandSection
              fingers={fingers}
              guidedPhysio={guidedPhysio}
              isLight={isLight}
            />

            <GraphSection history={history} />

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
          </>
        )}
      </main>

      <Footer isSerialConnected={isSerialConnected} />
    </div>
  );
}
