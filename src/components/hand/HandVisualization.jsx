/**
 * components/hand/HandVisualization.jsx
 *
 * Sculpted 3D Live Hand visualization for Live Hand Activity.
 * Drag anywhere on the 3D canvas to inspect finger flexion from all angles.
 */

import { useRef } from 'react';
import { motion } from 'framer-motion';
import SingleHand3DCanvas from './GhostHand3D';
import { FINGER_SVG_COLORS } from '../../constants/fingers';

export default function HandVisualization({ fingers = [], isLight = false }) {
  const rotationRef = useRef({ x: 0.12, y: -0.42 });
  const fingerMap = {};
  fingers.forEach(f => { fingerMap[f.id] = f; });

  const getActive  = id => { const f = fingerMap[id]; return f ? f.percent > 50 : false; };
  const getPercent = id => { const f = fingerMap[id]; return f ? f.percent : 0; };

  const livePercentages = {
    thumb:  getPercent('thumb'),
    index:  getPercent('index'),
    middle: getPercent('middle'),
    ring:   getPercent('ring'),
    little: getPercent('little'),
  };

  const FINGER_IDS = ['thumb', 'index', 'middle', 'ring', 'little'];

  return (
    <div className="flex flex-col items-center gap-3.5 w-full">
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {[
          { label: '3/4 View', x: 0.12, y: -0.42 },
          { label: 'Side View', x: 0.06, y: -1.45 },
          { label: 'Front View', x: 0.05, y: 0 },
          { label: 'Top-Down', x: 0.88, y: -0.25 },
        ].map(preset => (
          <button
            key={preset.label}
            onClick={() => { rotationRef.current = { x: preset.x, y: preset.y }; }}
            className="px-2.5 py-1 rounded-md text-[10px] font-mono border transition-colors"
            style={{
              borderColor: isLight ? 'rgba(148,163,184,0.4)' : 'rgba(255,255,255,0.14)',
              color: isLight ? '#334155' : '#95B2CC',
              background: isLight ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.04)',
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <SingleHand3DCanvas
        percentages={livePercentages}
        isGhost={false}
        isLight={isLight}
        sharedRotationRef={rotationRef}
      />

      {/* Sensor reading mini-bars */}
      <div className="flex gap-3">
        {FINGER_IDS.map(id => {
          const pc = getPercent(id);
          const color = FINGER_SVG_COLORS[id].activeStroke;
          return (
            <div key={id} className="flex flex-col items-center gap-1">
              <div className="w-8 h-1 rounded-full" style={{ background: '#152440' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: getActive(id) ? color : '#2A3F58', width: `${pc}%` }}
                  animate={{ width: `${pc}%` }}
                  transition={{ type: 'spring', stiffness: 60 }}
                />
              </div>
              <span className="label-mono" style={{ fontSize: '0.6rem', color: getActive(id) ? color : '#7090B0' }}>
                {id.charAt(0).toUpperCase()}
              </span>
            </div>
          );
        })}
      </div>

      <p className="label-mono text-center" style={{ color: '#7090B0', fontSize: '0.6rem', letterSpacing: '0.1em' }}>
        DRAG 3D HAND TO ROTATE · LIVE GLOVE TELEMETRY
      </p>
    </div>
  );
}
