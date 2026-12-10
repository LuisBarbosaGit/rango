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
          borderRadius: 12,
          padding: '22px 20px',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
          overflow: 'hidden',
          position: 'relative',
          minHeight: 'clamp(250px, 40vw, 330px)',
          boxShadow: '0 16px 34px -14px rgba(225, 29, 72, 0.45)',
        }}
      >
        {active.image_url ? (
          <img
            src={active.image_url}
            alt={active.title}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 0,
            }}
          />
        ) : null}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            background:
              'linear-gradient(180deg, rgba(28, 25, 23, 0.25) 0%, rgba(28, 25, 23, 0.84) 100%)',
          }}
        />
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 520 }}>
          {active.badge_text ? (
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(255,255,255,0.22)',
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
              fontSize: 'clamp(1.2rem, 3.8vw, 1.7rem)',
              fontWeight: 900,
              lineHeight: 1.15,
              textShadow: '0 2px 10px rgba(0,0,0,0.35)',
            }}
          >
            {active.title}
          </h2>
          <p
            style={{
              margin: '0 0 14px',
              fontSize: '0.88rem',
              lineHeight: 1.4,
              opacity: 0.96,
              maxWidth: 460,
              textShadow: '0 1px 6px rgba(0,0,0,0.35)',
            }}
          >
            {active.subtitle}
          </p>
          <button
            type="button"
            onClick={() => onAction(active)}
            style={{
              minHeight: 42,
              padding: '9px 18px',
              borderRadius: 999,
              border: 'none',
              background: '#FFFFFF',
              color: '#E11D48',
              fontWeight: 800,
              fontSize: '0.86rem',
              cursor: 'pointer',
              boxShadow: '0 6px 14px rgba(0,0,0,0.2)',
            }}
          >
            {active.cta_label} →
          </button>
        </div>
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
