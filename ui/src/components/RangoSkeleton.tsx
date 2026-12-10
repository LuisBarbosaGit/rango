import React from 'react';

export interface RangoSkeletonProps {
  variant?: 'home' | 'cards';
}

export const RangoSkeleton: React.FC<RangoSkeletonProps> = ({ variant = 'home' }) => {
  return (
    <div aria-label="Carregando conteúdo" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {variant === 'home' ? (
        <div className="rango-skeleton" style={{ height: 164, borderRadius: 24 }} />
      ) : null}
      <div style={{ display: 'flex', gap: 10, overflow: 'hidden' }}>
        {[1, 2, 3].map((k) => (
          <div key={k} className="rango-skeleton" style={{ flex: '0 0 120px', height: 106 }} />
        ))}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 14,
        }}
      >
        {[1, 2, 3].map((k) => (
          <div key={k} className="rango-skeleton" style={{ height: 220, borderRadius: 20 }} />
        ))}
      </div>
    </div>
  );
};
