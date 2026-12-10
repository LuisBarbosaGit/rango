import React from 'react';

export interface AiFloatingButtonProps {
  onClick: () => void;
  withBottomNavOffset?: boolean;
  promptText?: string;
}

export const AiFloatingButton: React.FC<AiFloatingButtonProps> = ({
  onClick,
  withBottomNavOffset = false,
  promptText = 'O que você quer pedir hoje?',
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        right: 16,
        bottom: withBottomNavOffset ? 86 : 20,
        zIndex: 1200,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={`${promptText} Abrir Rango IA`}
        style={{
          position: 'relative',
          background: '#FFFFFF',
          color: '#1C1917',
          border: '1.5px solid #FED7AA',
          borderRadius: 18,
          padding: '8px 13px',
          fontWeight: 800,
          fontSize: '0.78rem',
          lineHeight: 1.2,
          boxShadow: '0 10px 24px -8px rgba(28, 25, 23, 0.28)',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        <span>{promptText}</span>
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: -7,
            top: '50%',
            transform: 'translateY(-50%) rotate(45deg)',
            width: 11,
            height: 11,
            background: '#FFFFFF',
            borderTop: '1.5px solid #FED7AA',
            borderRight: '1.5px solid #FED7AA',
          }}
        />
      </button>

      <button
        type="button"
        onClick={onClick}
        aria-label="Recomendar com Rango IA"
        className="rango-anim-pulse-glow"
        style={{
          width: 58,
          height: 58,
          borderRadius: 999,
          border: '2.5px solid #FFFFFF',
          background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
          color: '#FFFFFF',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
          boxShadow: '0 14px 28px -6px rgba(225, 29, 72, 0.55)',
          flexShrink: 0,
        }}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3v3"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="12" cy="2.5" r="1.4" fill="#FDE68A" />
          <rect
            x="4"
            y="6"
            width="16"
            height="13"
            rx="5"
            fill="#FFFFFF"
            fillOpacity="0.16"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <circle cx="9.2" cy="11.5" r="1.5" fill="#FFFFFF" />
          <circle cx="14.8" cy="11.5" r="1.5" fill="#FFFFFF" />
          <path
            d="M9 15c1 1 5 1 6 0"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
};
