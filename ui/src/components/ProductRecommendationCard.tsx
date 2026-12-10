import React from 'react';
import { formatPriceBRL, type MenuItem } from '@rango/shared';

export interface ProductRecommendationCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export const ProductRecommendationCard: React.FC<ProductRecommendationCardProps> = ({
  item,
  onSelect,
}) => {
  const effectivePrice = item.promo_price ?? item.price;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      style={{
        flex: '0 0 auto',
        width: 196,
        padding: 0,
        borderRadius: 18,
        border: '1px solid #F2E6DC',
        background: '#FFFFFF',
        overflow: 'hidden',
        textAlign: 'left',
        cursor: 'pointer',
        boxShadow: '0 8px 20px -12px rgba(28, 25, 23, 0.18)',
      }}
    >
      <div style={{ position: 'relative', height: 112 }}>
        <img
          src={
            item.image_url ||
            'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80'
          }
          alt={item.name}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {item.promo_price ? (
          <span
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              padding: '3px 8px',
              borderRadius: 999,
              background: '#E11D48',
              color: '#FFFFFF',
              fontSize: '0.68rem',
              fontWeight: 800,
            }}
          >
            Oferta do dia
          </span>
        ) : null}
      </div>
      <div style={{ padding: '10px 12px' }}>
        <div style={{ fontSize: '0.7rem', color: '#FF5A1F', fontWeight: 800, marginBottom: 2 }}>
          {item.establishment_name || item.section_name}
        </div>
        <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#1C1917', lineHeight: 1.25 }}>
          {item.name}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
          <span style={{ fontSize: '0.94rem', fontWeight: 900, color: '#E11D48' }}>
            {formatPriceBRL(Number(effectivePrice))}
          </span>
          {item.promo_price ? (
            <span
              style={{
                fontSize: '0.74rem',
                color: '#A8A29E',
                textDecoration: 'line-through',
              }}
            >
              {formatPriceBRL(Number(item.price))}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
};
