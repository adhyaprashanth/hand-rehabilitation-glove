/**
 * data/patientsData.js
 *
 * Mock clinical patient database for the Physiotherapist Portal.
 * Includes diagnosis, baseline vs current Range of Motion (ROM in degrees),
 * weekly recovery progression, exercise prescriptions, session logs, and clinical notes.
 */

export const INITIAL_PATIENTS = [
  {
    id: 'p-1',
    name: 'Rajesh Kumar',
    age: 54,
    gender: 'Male',
    diagnosis: 'Post-Stroke Left Hemiparesis (Ischemic)',
    affectedHand: 'Left Hand (Dominant)',
    therapist: 'Dr. Sarah Jenkins, MPT',
    rehabStage: 'Subacute Recovery - Stage IV',
    startDate: '2026-10-15',
    currentWeek: 'Week 5',
    totalSessionsPrescribed: 30,
    sessionsCompleted: 22,
    complianceRate: 91,
    status: 'Improving',
    statusColor: '#10B981', // Emerald
    baselineROM: 28, // degrees avg
    currentROM: 74,  // degrees avg
    targetROM: 85,   // degrees avg
    responseLatencyMs: 38, // Sensor response time / muscle recruitment latency
    prescriptions: [
      { id: 'rx-1', exerciseId: 'hand-flexion', name: 'Gross Hand Flexion (Fist)', targetReps: 15, targetAngleDeg: 75, setsPerDay: 3, status: 'Active' },
      { id: 'rx-2', exerciseId: 'hand-extension', name: 'Hand Extension (Finger Open)', targetReps: 12, targetAngleDeg: 20, setsPerDay: 3, status: 'Active' },
      { id: 'rx-3', exerciseId: 'pinch-movement', name: 'Opposition / Precision Pinch', targetReps: 10, targetAngleDeg: 50, setsPerDay: 2, status: 'Active' },
    ],
    weeklyROMHistory: [
      { week: 'Wk 1 (Baseline)', thumb: 25, index: 30, middle: 28, ring: 20, little: 18, composite: 24.2 },
      { week: 'Wk 2', thumb: 38, index: 42, middle: 40, ring: 32, little: 28, composite: 36.0 },
      { week: 'Wk 3', thumb: 52, index: 58, middle: 55, ring: 46, little: 40, composite: 50.2 },
      { week: 'Wk 4', thumb: 64, index: 70, middle: 68, ring: 59, little: 52, composite: 62.6 },
      { week: 'Wk 5 (Current)', thumb: 72, index: 81, middle: 79, ring: 70, little: 66, composite: 73.6 },
    ],
    fingerROMBreakdown: [
      { finger: 'Thumb', baseline: 25, current: 72, normal: 85 },
      { finger: 'Index', baseline: 30, current: 81, normal: 90 },
      { finger: 'Middle', baseline: 28, current: 79, normal: 90 },
      { finger: 'Ring', baseline: 20, current: 70, normal: 85 },
      { finger: 'Little', baseline: 18, current: 66, normal: 80 },
    ],
    dailyRepsHistory: [
      { day: 'Mon', completed: 35, target: 30 },
      { day: 'Tue', completed: 32, target: 30 },
      { day: 'Wed', completed: 30, target: 30 },
      { day: 'Thu', completed: 38, target: 30 },
      { day: 'Fri', completed: 36, target: 30 },
      { day: 'Sat', completed: 28, target: 30 },
      { day: 'Sun', completed: 34, target: 30 },
    ],
    clinicalNotes: [
      {
        id: 'cn-1',
        date: '2026-11-18',
        doctor: 'Dr. Sarah Jenkins, MPT',
        note: 'Significant reduction in flexor spasticity (Modified Ashworth Scale improved from 2 to 1). Index and middle finger voluntary extension has reached 79°. Patient instructed to focus on thumb opposition pinch control.',
      },
      {
        id: 'cn-2',
        date: '2026-11-10',
        doctor: 'Dr. Sarah Jenkins, MPT',
        note: 'Completed 15 sessions. Good compliance with home glove routine. Sensory feedback threshold lowered; response recruitment latency dropped from 72ms to 38ms.',
      },
    ],
  },
  {
    id: 'p-2',
    name: 'Ananya Sharma',
    age: 32,
    gender: 'Female',
    diagnosis: 'Carpal Tunnel Syndrome (Post-Endoscopic Release)',
    affectedHand: 'Right Hand (Dominant)',
    therapist: 'Dr. Sarah Jenkins, MPT',
    rehabStage: 'Post-Op Week 3 - Scar Mobilization & Tendon Gliding',
    startDate: '2026-11-01',
    currentWeek: 'Week 3',
    totalSessionsPrescribed: 20,
    sessionsCompleted: 14,
    complianceRate: 95,
    status: 'Near Target',
    statusColor: '#3B82F6', // Blue
    baselineROM: 45,
    currentROM: 82,
    targetROM: 90,
    responseLatencyMs: 25,
    prescriptions: [
      { id: 'rx-4', exerciseId: 'finger-flexion', name: 'Isolated Tendon Gliding', targetReps: 15, targetAngleDeg: 85, setsPerDay: 4, status: 'Active' },
      { id: 'rx-5', exerciseId: 'pinch-movement', name: 'Pinch & Grip Strength', targetReps: 12, targetAngleDeg: 60, setsPerDay: 2, status: 'Active' },
    ],
    weeklyROMHistory: [
      { week: 'Wk 1 (Baseline)', thumb: 45, index: 48, middle: 42, ring: 46, little: 50, composite: 46.2 },
      { week: 'Wk 2', thumb: 62, index: 68, middle: 64, ring: 65, little: 70, composite: 65.8 },
      { week: 'Wk 3 (Current)', thumb: 80, index: 86, middle: 82, ring: 80, little: 83, composite: 82.2 },
    ],
    fingerROMBreakdown: [
      { finger: 'Thumb', baseline: 45, current: 80, normal: 85 },
      { finger: 'Index', baseline: 48, current: 86, normal: 90 },
      { finger: 'Middle', baseline: 42, current: 82, normal: 90 },
      { finger: 'Ring', baseline: 46, current: 80, normal: 85 },
      { finger: 'Little', baseline: 50, current: 83, normal: 80 },
    ],
    dailyRepsHistory: [
      { day: 'Mon', completed: 25, target: 25 },
      { day: 'Tue', completed: 27, target: 25 },
      { day: 'Wed', completed: 26, target: 25 },
      { day: 'Thu', completed: 28, target: 25 },
      { day: 'Fri', completed: 25, target: 25 },
      { day: 'Sat', completed: 24, target: 25 },
      { day: 'Sun', completed: 26, target: 25 },
    ],
    clinicalNotes: [
      {
        id: 'cn-3',
        date: '2026-11-15',
        doctor: 'Dr. Sarah Jenkins, MPT',
        note: 'Median nerve decompression symptoms resolved (no nocturnal paresthesia). Grip strength recovering at 88% of contralateral normal. Full discharge anticipated by end of Week 4.',
      },
    ],
  },
  {
    id: 'p-3',
    name: 'Vikramaditya Roy',
    age: 68,
    gender: 'Male',
    diagnosis: 'Parkinsonian Tremor & Digital Rigidity (Hoehn & Yahr Stage 2)',
    affectedHand: 'Right Hand',
    therapist: 'Dr. Sarah Jenkins, MPT',
    rehabStage: 'Maintenance & Dexterity Preservation',
    startDate: '2026-09-20',
    currentWeek: 'Week 8',
    totalSessionsPrescribed: 40,
    sessionsCompleted: 31,
    complianceRate: 84,
    status: 'Stable',
    statusColor: '#F59E0B', // Amber
    baselineROM: 35,
    currentROM: 61,
    targetROM: 75,
    responseLatencyMs: 65,
    prescriptions: [
      { id: 'rx-6', exerciseId: 'hand-flexion', name: 'Rhythmic Gross Flexion', targetReps: 12, targetAngleDeg: 65, setsPerDay: 2, status: 'Active' },
      { id: 'rx-7', exerciseId: 'finger-extension', name: 'Finger Extension Hold', targetReps: 10, targetAngleDeg: 25, setsPerDay: 2, status: 'Active' },
    ],
    weeklyROMHistory: [
      { week: 'Wk 1 (Baseline)', thumb: 32, index: 36, middle: 34, ring: 30, little: 28, composite: 32.0 },
      { week: 'Wk 3', thumb: 44, index: 48, middle: 45, ring: 40, little: 38, composite: 43.0 },
      { week: 'Wk 5', thumb: 54, index: 57, middle: 55, ring: 50, little: 46, composite: 52.4 },
      { week: 'Wk 8 (Current)', thumb: 62, index: 66, middle: 64, ring: 58, little: 54, composite: 60.8 },
    ],
    fingerROMBreakdown: [
      { finger: 'Thumb', baseline: 32, current: 62, normal: 85 },
      { finger: 'Index', baseline: 36, current: 66, normal: 90 },
      { finger: 'Middle', baseline: 34, current: 64, normal: 90 },
      { finger: 'Ring', baseline: 30, current: 58, normal: 85 },
      { finger: 'Little', baseline: 28, current: 54, normal: 80 },
    ],
    dailyRepsHistory: [
      { day: 'Mon', completed: 20, target: 22 },
      { day: 'Tue', completed: 22, target: 22 },
      { day: 'Wed', completed: 18, target: 22 },
      { day: 'Thu', completed: 21, target: 22 },
      { day: 'Fri', completed: 19, target: 22 },
      { day: 'Sat', completed: 20, target: 22 },
      { day: 'Sun', completed: 23, target: 22 },
    ],
    clinicalNotes: [
      {
        id: 'cn-4',
        date: '2026-11-12',
        doctor: 'Dr. Sarah Jenkins, MPT',
        note: 'Bradykinesia during opening phases. Visual pacing feedback on dashboard helps maintain repetition rhythm.',
      },
    ],
  },
];
