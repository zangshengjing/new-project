'use client';

import React, { useMemo } from 'react';

export default function MeteorShower({ count = 4 }) {
  const meteors = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      top: Math.random() * 25,
      left: `${Math.random() * 100}%`,
      delay: Math.random() * 15 + 5, // 长间隔
      duration: Math.random() * 3 + 4, // 慢速飞行
    }));
  }, [count]);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* 渐变背景 */}
      <div 
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse 120% 60% at 50% 0%, rgba(30, 58, 138, 0.12) 0%, transparent 60%)',
        }}
      />
      
      {/* 星点 - 更小更暗，远处感 */}
      {Array.from({ length: 60 }, (_, i) => (
        <div
          key={`star-${i}`}
          className="animate-twinkle"
          style={{
            position: 'absolute',
            width: Math.random() * 1 + 0.3,
            height: Math.random() * 1 + 0.3,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 60}%`,
            background: '#fff',
            borderRadius: '50%',
            opacity: Math.random() * 0.3 + 0.1,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${Math.random() * 3 + 2}s`,
          }}
        />
      ))}

      {/* 流星 - 远处感：小、慢、淡 */}
      {meteors.map((m) => (
        <div
          key={m.id}
          style={{
            position: 'absolute',
            top: `${m.top}%`,
            left: m.left,
            width: '60px',
            height: '1px',
            background: 'linear-gradient(to left, transparent, rgba(200, 220, 255, 0.4), rgba(255, 255, 255, 0.6), transparent)',
            transform: 'rotate(-35deg)',
            transformOrigin: 'left center',
            animation: `meteor-fly ${m.duration}s linear ${m.delay}s infinite`,
          }}
        >
          {/* 流星头 - 小而淡 */}
          <div 
            style={{
              position: 'absolute',
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              width: '2px',
              height: '2px',
              background: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '50%',
              boxShadow: '0 0 4px 2px rgba(200, 220, 255, 0.5)',
            }}
          />
        </div>
      ))}
    </div>
  );
}
