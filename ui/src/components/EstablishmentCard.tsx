import React from 'react';
import {
  formatPriceTier,
  generateEstablishmentHighlightTags,
  getOpeningStatus,
  type Establishment,
} from '@rango/shared';

export interface EstablishmentCardProps {
  establishment: Establishment;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  onOpen: (establishment: Establishment) => void;
}

export const EstablishmentCard: React.FC<EstablishmentCardProps> = ({
  establishment,
  isFavorite = false,
  onToggleFavorite,
  onOpen,
}) => {
  const status = getOpeningStatus(establishment.opening_hours);
  const highlightTags = generateEstablishmentHighlightTags(establishment);

  return (
    <article
      className="rango-card-interactive"
      onClick={() => onOpen(establishment)}
      style={{
        background: '#FFFFFF',
        borderRadius: 20,
        border: '1px solid #F2E6DC',
        overflow: 'hidden',
        cursor: 'pointer',
        boxShadow: '0 10px 26px -14px rgba(28, 25, 23, 0.2)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ position: 'relative', height: 150, overflow: 'hidden' }}>
        <img
          src={establishment.cover_image_url}
          alt={establishment.name}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.08) 40%, rgba(28,25,23,0.7) 100%)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: '4px 10px',
            borderRadius: 999,
            fontSize: '0.72rem',
            fontWeight: 800,
            background: status.closingSoon
              ? '#FEF3C7'
              : status.isOpen
                ? '#DCFCE7'
                : '#FEE2E2',
            color: status.closingSoon
              ? '#92400E'
              : status.isOpen
                ? '#166534'
                : '#991B1B',
          }}
        >
          {status.closingSoon
            ? `⏳ Fecha em ${status.minutesUntilClose} min`
            : status.isOpen
              ? '● Aberto agora'
              : '● Fechado'}
        </span>

        {onToggleFavorite ? (
          <button
            type="button"
            aria-label={isFavorite ? 'Remover dos favoritos' : 'Favoritar estabelecimento'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(establishment.id);
            }}
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              width: 38,
              height: 38,
              borderRadius: 999,
              border: 'none',
              background: 'rgba(255,255,255,0.92)',
              cursor: 'pointer',
              fontSize: '1.05rem',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {isFavorite ? '❤️' : '🤍'}
          </button>
        ) : null}

        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: '#FFFFFF',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          <span>{establishment.neighborhood}</span>
          <span>
            ⭐ {Number(establishment.avg_rating).toFixed(1)} ({establishment.review_count})
          </span>
        </div>
      </div>

      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1C1917' }}>
            {establishment.name}
          </h3>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FF5A1F' }}>
            {formatPriceTier(establishment.price_tier)}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: '0.82rem', color: '#78716C', lineHeight: 1.38 }}>
          {establishment.short_description}
        </p>
        {highlightTags.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {highlightTags.map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: 999,
                  background: '#FFF0E8',
                  color: '#C2410C',
                }}
              >
                ✨ {tag}
              </span>
            ))}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 4,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.76rem',
            color: '#57534E',
            fontWeight: 700,
          }}
        >
          <span>
            {establishment.distance_km !== undefined
              ? `📍 ${establishment.distance_km.toFixed(1)} km`
              : `📍 ${establishment.city}`}
          </span>
          <span style={{ color: '#128C7E' }}>WhatsApp direto →</span>
        </div>
      </div>
    </article>
  );
};
