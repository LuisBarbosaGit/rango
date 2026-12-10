import React from 'react';

export interface RangoLogoProps {
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

export const RangoLogo: React.FC<RangoLogoProps> = ({ size = 'md', subtitle }) => {
  const boxSize = size === 'sm' ? 34 : size === 'lg' ? 46 : 40;
  const fontSize = size === 'sm' ? '1.15rem' : size === 'lg' ? '1.65rem' : '1.35rem';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div
        aria-hidden="true"
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: 14,
          background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
          display: 'grid',
          placeItems: 'center',
          boxShadow: '0 8px 20px -6px rgba(225, 29, 72, 0.45)',
          color: '#FFFFFF',
          fontWeight: 900,
          fontSize: size === 'sm' ? '1rem' : '1.2rem',
          flexShrink: 0,
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2C9.5 6 6 8.2 6 13a6 6 0 1 0 12 0c0-3-1.4-5.2-3-7-.4 1.9-1.4 3-2.6 3.2C13 7 12.6 4.4 12 2Z"
            fill="currentColor"
          />
        </svg>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
        <span
          style={{
            fontSize,
            fontWeight: 900,
            letterSpacing: '-0.03em',
            background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Rango
        </span>
        {subtitle ? (
          <span style={{ fontSize: '0.7rem', color: '#78716C', fontWeight: 600 }}>{subtitle}</span>
        ) : null}
      </div>
    </div>
  );
};
