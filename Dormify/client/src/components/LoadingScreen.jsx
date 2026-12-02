import React, { useEffect, useState } from 'react';

export default function LoadingScreen({ onFinish }) {
  const [progress, setProgress] = useState(0);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            setHidden(true);
            onFinish?.();
          }, 400);
          return 100;
        }
        return prev + 12;
      });
    }, 90);

    return () => clearInterval(timer);
  }, [onFinish]);

  if (hidden) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: '#121212',
        color: '#faf8f5',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'opacity 0.6s cubic-bezier(0.77, 0, 0.175, 1)',
        opacity: progress >= 100 ? 0 : 1,
        pointerEvents: progress >= 100 ? 'none' : 'auto',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '1.5rem', color: '#202020' }}>🏠</span>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.4rem',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              color: '#faf8f5',
            }}
          >
            Dormify
          </span>
        </div>
        <div style={{ fontSize: '0.8rem', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(250,248,245,0.45)' }}>
          Hostel Management System
        </div>

        {/* Progress Bar */}
        <div
          style={{
            width: '180px',
            height: '2px',
            backgroundColor: 'rgba(250, 248, 245, 0.15)',
            borderRadius: '999px',
            overflow: 'hidden',
            marginTop: '0.5rem',
          }}
        >
          <div
            style={{
              height: '100%',
              backgroundColor: '#202020',
              width: `${progress}%`,
              transition: 'width 0.15s ease-out',
            }}
          />
        </div>
      </div>
    </div>
  );
}
