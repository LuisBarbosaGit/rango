import React, { useEffect, useState } from 'react';
import type { Banner } from '@rango/shared';

export interface AnimatedBannerCarouselProps {
  banners: Banner[];
  onAction: (banner: Banner) => void;
}

export const AnimatedBannerCarousel: React.FC<AnimatedBannerCarouselProps> = ({
  banners,
  onAction,
}) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  if (!banners.length) return null;
  const active = banners[index % banners.length];
  const animClass =
    active.animation_style === 'gradient-shift'
      ? 'rango-anim-gradient-shift'
      : active.animation_style === 'pulse-glow'
        ? 'rango-anim-pulse-glow'
        : active.animation_style === 'float'
          ? 'rango-anim-float'
          : '';

  return (
    <section aria-label="Destaques Rango" style={{ position: 'relative' }}>
      <div
        className={animClass}
        style={{
          background: active.bg_gradient,
          borderRadius: 24,
          padding: '18px 18px',
          color: '#FFFFFF',
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          gap: 14,
          alignItems: 'center',
          overflow: 'hidden',
          position: 'relative',
          minHeight: 164,
          boxShadow: '0 16px 34px -14px rgba(225, 29, 72, 0.45)',
        }}
      >
        <div style={{ zIndex: 1 }}>
          {active.badge_text ? (
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(6px)',
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.02em',
                marginBottom: 8,
              }}
            >
              {active.badge_text}
            </span>
          ) : null}
          <h2
            style={{
              margin: '0 0 6px',
              fontSize: 'clamp(1.1rem, 3.6vw, 1.55rem)',
              fontWeight: 900,
              lineHeight: 1.15,
            }}
          >
            {active.title}
          </h2>
          <p
            style={{
              margin: '0 0 12px',
              fontSize: '0.84rem',
              lineHeight: 1.38,
              opacity: 0.94,
              maxWidth: 440,
            }}
          >
            {active.subtitle}
          </p>
          <button
            type="button"
            onClick={() => onAction(active)}
            style={{
              minHeight: 40,
              padding: '8px 16px',
              borderRadius: 999,
              border: 'none',
              background: '#FFFFFF',
              color: '#E11D48',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              boxShadow: '0 6px 14px rgba(0,0,0,0.14)',
            }}
          >
            {active.cta_label} →
          </button>
        </div>

        <img
          src={active.image_url}
          alt={active.title}
          style={{
            width: 104,
            height: 112,
            objectFit: 'cover',
            borderRadius: 18,
            border: '2px solid rgba(255,255,255,0.45)',
            boxShadow: '0 10px 20px rgba(0,0,0,0.2)',
          }}
        />
      </div>

      {banners.length > 1 ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 6,
            marginTop: 10,
          }}
        >
          {banners.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              aria-label={`Banner ${idx + 1}: ${b.title}`}
              onClick={() => setIndex(idx)}
              style={{
                width: idx === index % banners.length ? 22 : 8,
                height: 8,
                borderRadius: 999,
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: idx === index % banners.length ? '#FF5A1F' : '#E7D7CB',
              }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
};
