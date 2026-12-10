import React from 'react';
import type { AdPlacement } from '@rango/shared';

export interface AdBannerSlotProps {
  ad?: AdPlacement;
  compact?: boolean;
}

export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({ ad, compact = false }) => {
  const title = ad?.title || 'Espaço Google Ads • Rango Local';
  const subtitle =
    ad?.subtitle || 'Anúncio discreto e não invasivo que mantém o Rango gratuito para o bairro.';

  return (
    <aside
      aria-label="Publicidade discreta"
      style={{
        borderRadius: 18,
        border: '1px dashed #FDBA74',
        background: 'linear-gradient(90deg, #FFF7ED 0%, #FFF1F2 100%)',
        padding: compact ? '12px 14px' : '16px 18px',
        minHeight: compact ? 84 : 112,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span
          style={{
            fontSize: '0.65rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#EA580C',
            background: '#FFFFFF',
            padding: '2px 8px',
            borderRadius: 999,
            border: '1px solid #FED7AA',
          }}
        >
          Publicidade • {ad?.sponsor_name || 'Google Ads'}
        </span>
        {ad?.adsense_slot_id ? (
          <span style={{ fontSize: '0.68rem', color: '#78716C' }}>Slot #{ad.adsense_slot_id}</span>
        ) : null}
      </div>

      {ad?.ad_type === 'partner_banner' && ad.banner_image_url ? (
        <a
          href={ad.target_url || '#'}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'grid',
            gridTemplateColumns: '72px 1fr auto',
            gap: 12,
            alignItems: 'center',
            textDecoration: 'none',
            color: '#1C1917',
          }}
        >
          <img
            src={ad.banner_image_url}
            alt={title}
            loading="lazy"
            style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 10 }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{title}</div>
            <div style={{ fontSize: '0.76rem', color: '#78716C' }}>{subtitle}</div>
          </div>
          <span style={{ fontWeight: 800, fontSize: '0.78rem', color: '#E11D48' }}>Ver →</span>
        </a>
      ) : (
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#1C1917' }}>{title}</div>
          <div style={{ fontSize: '0.76rem', color: '#78716C', marginTop: 2 }}>{subtitle}</div>
        </div>
      )}
    </aside>
  );
};
