import React from 'react';
import { ZE_IMAGES } from '../data/zePelintra.js';

const EMBERS = [
  { left: '8%', size: 4, delay: '0s', duration: '11s', color: '#F5D67A' },
  { left: '19%', size: 3, delay: '2.5s', duration: '13s', color: '#ef4444' },
  { left: '31%', size: 5, delay: '1.2s', duration: '10s', color: '#fbbf24' },
  { left: '44%', size: 3, delay: '4.1s', duration: '14s', color: '#f87171' },
  { left: '58%', size: 4, delay: '0.8s', duration: '12s', color: '#F5D67A' },
  { left: '69%', size: 3, delay: '3.4s', duration: '15s', color: '#dc2626' },
  { left: '82%', size: 5, delay: '1.9s', duration: '11.5s', color: '#fbbf24' },
  { left: '92%', size: 3, delay: '5s', duration: '13.5s', color: '#f59e0b' },
];

export const BackgroundEffects: React.FC = () => {
  return (
    <div
      id="mp_spiritual_bg"
      className="fixed inset-0 -z-50 overflow-hidden bg-[#070506] select-none pointer-events-none w-screen h-screen"
    >
      <img
        src={ZE_IMAGES.bg}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover scale-[1.03]"
      />

      {/* Contrast scrim so typography remains effortlessly legible */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070506]/78 via-[#0d0507]/66 to-[#070506]/90" />

      {/* Animated bohemian streetlamp glows (crimson + warm amber) */}
      <div className="animate-lamp absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-red-700/28 blur-[120px]" />
      <div
        className="animate-lamp absolute top-1/4 -right-28 h-[460px] w-[460px] rounded-full bg-amber-500/20 blur-[130px]"
        style={{ animationDelay: '2.5s' }}
      />
      <div
        className="animate-lamp absolute -bottom-24 left-1/3 h-[380px] w-[380px] rounded-full bg-red-800/25 blur-[110px]"
        style={{ animationDelay: '4s' }}
      />

      {/* Subtle drifting smoke layers */}
      <div className="animate-smoke absolute inset-x-0 bottom-0 h-[45vh] bg-[radial-gradient(ellipse_at_bottom,rgba(255,235,205,0.12),transparent_68%)]" />

      {/* Rising golden and ruby embers */}
      <div className="absolute inset-0 overflow-hidden">
        {EMBERS.map((ember, idx) => (
          <span
            key={idx}
            className="animate-ember absolute bottom-[-16px] rounded-full"
            style={{
              left: ember.left,
              width: `${ember.size}px`,
              height: `${ember.size}px`,
              backgroundColor: ember.color,
              boxShadow: `0 0 10px ${ember.color}, 0 0 18px ${ember.color}`,
              animationDelay: ember.delay,
              animationDuration: ember.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
};
