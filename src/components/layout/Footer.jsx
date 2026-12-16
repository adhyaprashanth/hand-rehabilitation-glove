/**
 * components/layout/Footer.jsx — DEXTER dark theme
 */

import { Radio } from 'lucide-react';

export default function Footer({ isSerialConnected = false }) {
  return (
    <footer style={{ background: '#08111F', borderTop: '1px solid #1A2844' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">

        {/* Brand — matched to Home Page DEXTER wordmark */}
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 38 38" className="w-8 h-8 flex-shrink-0" aria-hidden="true">
            <defs>
              <radialGradient id="dexter-logo-footer" cx="30%" cy="20%">
                <stop stopColor="#7d9efa" />
                <stop offset="1" stopColor="#4674e9" />
              </radialGradient>
            </defs>
            <circle cx="23" cy="15" r="14" fill="url(#dexter-logo-footer)" />
            <circle cx="10" cy="27" r="8" fill="#6389f0" />
            <circle cx="15" cy="8" r="3.5" fill="#b2c7ff" opacity=".45" />
          </svg>
          <div className="flex flex-col leading-none gap-[4px]">
            <span className="text-[20px] font-semibold tracking-[-1px] text-white">DEXTER</span>
            <span
              style={{
                fontSize: '7px',
                fontWeight: 500,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
                color: '#7c96cc',
                marginLeft: '1px',
              }}
            >
              REHAB GLOVE
            </span>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Radio className="w-3 h-3" style={{ color: isSerialConnected ? '#34D399' : '#64748B' }} />
            <span
              className="label-mono"
              style={{
                color: isSerialConnected ? '#34D399' : '#94A3B8',
                fontSize: '0.6rem',
                letterSpacing: '0.08em',
              }}
            >
              {isSerialConnected ? 'ESP32 CONNECTED' : 'ESP32 STANDBY'}
            </span>
          </div>
          <span className="label-mono" style={{ color: '#4A6580', fontSize: '0.6rem' }}>
            5 SENSORS · ESP32 · WEBSERIAL
          </span>
        </div>
      </div>
    </footer>
  );
}
