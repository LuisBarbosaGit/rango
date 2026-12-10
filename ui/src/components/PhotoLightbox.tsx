import React, { useEffect } from 'react';

export interface LightboxPhoto {
  id: string;
  image_url: string;
  caption?: string | null;
}

export interface PhotoLightboxProps {
  photos: LightboxPhoto[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const isOpen = activeIndex !== null && photos.length > 0;
  const safeIndex = isOpen
    ? ((activeIndex % photos.length) + photos.length) % photos.length
    : 0;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') onChangeIndex((safeIndex + 1) % photos.length);
      else if (e.key === 'ArrowLeft')
        onChangeIndex((safeIndex - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, safeIndex, photos.length, onClose, onChangeIndex]);

  if (!isOpen) return null;
  const current = photos[safeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Galeria de fotos em tela cheia"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1600,
        background: 'rgba(12, 10, 9, 0.92)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 16,
        color: '#FFFFFF',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#FDBA74' }}>
          {safeIndex + 1} / {photos.length}
        </span>
        <button
          type="button"
          aria-label="Fechar galeria"
          onClick={onClose}
          style={{
            minWidth: 44,
            minHeight: 44,
            borderRadius: 999,
            border: 'none',
            background: 'rgba(255,255,255,0.16)',
            color: '#FFFFFF',
            fontWeight: 900,
            fontSize: '1.1rem',
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          position: 'relative',
          minHeight: 0,
        }}
      >
        {photos.length > 1 ? (
          <button
            type="button"
            aria-label="Foto anterior"
            onClick={() => onChangeIndex((safeIndex - 1 + photos.length) % photos.length)}
            style={{
              minWidth: 44,
              minHeight: 44,
              borderRadius: 999,
              border: 'none',
              background: 'rgba(255,255,255,0.18)',
              color: '#FFFFFF',
              fontSize: '1.2rem',
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            ‹
          </button>
        ) : null}

        <img
          src={current.image_url}
          alt={current.caption || 'Foto do estabelecimento'}
          style={{
            maxWidth: '100%',
            maxHeight: '72dvh',
            borderRadius: 18,
            objectFit: 'contain',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
          }}
        />

        {photos.length > 1 ? (
          <button
            type="button"
            aria-label="Próxima foto"
            onClick={() => onChangeIndex((safeIndex + 1) % photos.length)}
            style={{
              minWidth: 44,
              minHeight: 44,
              borderRadius: 999,
              border: 'none',
              background: 'rgba(255,255,255,0.18)',
              color: '#FFFFFF',
              fontSize: '1.2rem',
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            ›
          </button>
        ) : null}
      </div>

      <div style={{ textAlign: 'center', fontSize: '0.86rem', color: '#E7E5E4', minHeight: 24 }}>
        {current.caption || ''}
      </div>
    </div>
  );
};
