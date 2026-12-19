import React from 'react';

interface LoadingScreenProps {
  title?: string;
  subtitle?: string;
  fullPage?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  title = 'Loading...',
  subtitle = 'Please wait a moment',
  fullPage = true,
}) => {
  return (
    <div
      className={fullPage ? 'container' : ''}
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: fullPage ? '100vh' : '240px',
        padding: '32px 24px',
        textAlign: 'center',
        backgroundColor: fullPage ? 'var(--bg, #f8fafc)' : 'transparent',
      }}
    >
      <style>{`
        @keyframes tillo-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes tillo-spin-reverse {
          0% { transform: rotate(360deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes tillo-pulse {
          0%, 100% { transform: scale(0.95); opacity: 0.4; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
      `}</style>

      <div
        style={{
          position: 'relative',
          width: '64px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '20px',
        }}
      >
        {/* Subtle pulsing backdrop */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            backgroundColor: 'var(--primary, #003317)',
            opacity: 0.1,
            animation: 'tillo-pulse 1.8s ease-in-out infinite',
          }}
        />
        {/* Outer rotating ring */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '3px solid var(--border, #e2e8f0)',
            borderTopColor: 'var(--primary, #003317)',
            borderRightColor: 'var(--primary, #003317)',
            animation: 'tillo-spin 0.9s linear infinite',
          }}
        />
        {/* Inner counter-rotating ring */}
        <div
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            border: '2.5px solid transparent',
            borderBottomColor: 'var(--primary, #003317)',
            borderLeftColor: 'var(--primary, #003317)',
            opacity: 0.65,
            animation: 'tillo-spin-reverse 0.7s linear infinite',
          }}
        />
      </div>

      <h3
        style={{
          margin: 0,
          fontSize: '16px',
          fontWeight: 700,
          color: 'var(--text, #0f172a)',
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </h3>
      {subtitle && (
        <p
          style={{
            margin: '6px 0 0',
            fontSize: '13px',
            color: 'var(--text-secondary, #64748b)',
            maxWidth: '260px',
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default LoadingScreen;
