import React from 'react';

/**
 * Horizontal brand-blue stripe with subtle white zigzag pattern,
 * designed to pass behind auth form containers.
 */
export const AuthStripeBackground: React.FC = () => (
  <div
    aria-hidden="true"
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: '50%',
      transform: 'translateY(-50%)',
      height: 'clamp(220px, 34vh, 290px)',
      backgroundColor: '#075985',
      backgroundImage: 'linear-gradient(180deg, rgba(2, 132, 199, 0.88) 0%, rgba(7, 89, 133, 0.96) 100%)',
      borderTop: '1px solid rgba(255, 255, 255, 0.16)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.16)',
      pointerEvents: 'none',
      zIndex: 0,
      overflow: 'hidden',
    }}
  >
    <svg
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <pattern id="auth-stripe-zigzag" width="28" height="16" patternUnits="userSpaceOnUse">
          <path
            d="M0 11 L7 4 L14 11 L21 4 L28 11"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.1"
            strokeOpacity="0.11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#auth-stripe-zigzag)" />
    </svg>
  </div>
);

/**
 * Minimalist centered SIFO DRIVE wordmark for the top of auth forms.
 */
export const AuthBrandWordmark: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <div
    style={{
      position: 'relative',
      zIndex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '6px',
      marginBottom: '16px',
    }}
  >
    <div
      style={{
        fontSize: '0.85rem',
        fontWeight: 800,
        letterSpacing: '0.24em',
        textTransform: 'uppercase',
        color: isDark ? '#f8fafc' : '#0f172a',
        lineHeight: 1,
      }}
    >
      <span style={{ color: isDark ? '#38bdf8' : '#0284c7' }}>SIFO</span>{' '}
      <span>DRIVE</span>
    </div>
    <span
      style={{
        width: '28px',
        height: '2px',
        borderRadius: '999px',
        background: isDark ? '#38bdf8' : '#0284c7',
        opacity: 0.75,
      }}
    />
  </div>
);

/**
 * Translucent dimmed card style so the blue zigzag stripe remains subtly visible behind auth forms.
 */
export const getAuthGlassCardStyle = (isDark: boolean): React.CSSProperties => ({
  position: 'relative',
  zIndex: 1,
  background: isDark ? 'rgba(15, 23, 42, 0.76)' : 'rgba(255, 255, 255, 0.80)',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(255, 255, 255, 0.65)',
  boxShadow: isDark
    ? '0 20px 50px rgba(0, 0, 0, 0.45)'
    : '0 20px 50px rgba(7, 89, 133, 0.16)',
});
