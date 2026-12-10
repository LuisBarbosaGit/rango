import React from 'react';

export interface RatingStarsProps {
  value: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  value,
  interactive = false,
  onChange,
}) => {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            aria-label={`${star} estrela${star > 1 ? 's' : ''}`}
            onClick={() => interactive && onChange?.(star)}
            style={{
              background: 'transparent',
              border: 'none',
              padding: interactive ? '4px 2px' : 0,
              cursor: interactive ? 'pointer' : 'default',
              fontSize: interactive ? '1.35rem' : '0.95rem',
              color: filled ? '#FF5A1F' : '#D6D3D1',
              lineHeight: 1,
            }}
          >
            ★
          </button>
        );
      })}
    </div>
  );
};
