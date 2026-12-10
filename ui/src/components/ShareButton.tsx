import React, { useMemo, useState } from 'react';
import type { Establishment } from '@rango/shared';
import { buildShareEstablishmentData } from '@rango/shared';

export interface ShareButtonProps {
  establishment: Pick<Establishment, 'name' | 'slug' | 'neighborhood' | 'city'>;
  baseUrl?: string;
  compact?: boolean;
}

export function ShareButton({
  establishment,
  baseUrl,
  compact = false,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const shareData = useMemo(() => {
    const resolvedBase =
      baseUrl ??
      (typeof window !== 'undefined'
        ? window.location.origin
        : 'https://rango-app-gilt.vercel.app');
    return buildShareEstablishmentData(establishment, resolvedBase);
  }, [establishment, baseUrl]);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.url);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setMenuOpen(true);
    }
  };

  const handleShareClick = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareData.title,
          text: shareData.text,
          url: shareData.url,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    setMenuOpen((prev) => !prev);
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        onClick={() => void handleShareClick()}
        aria-label={`Compartilhar ${establishment.name}`}
        style={{
          minHeight: 42,
          padding: compact ? '0 12px' : '0 14px',
          borderRadius: 999,
          border: '1px solid #F2E6DC',
          background: '#FFFFFF',
          color: '#111827',
          fontWeight: 800,
          fontSize: 13,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        <span aria-hidden="true">↗</span>
        <span>{copied ? 'Copiado!' : compact ? 'Enviar' : 'Compartilhar'}</span>
      </button>

      {menuOpen ? (
        <div
          role="dialog"
          aria-label="Opções de compartilhamento"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 60,
            background: '#FFFFFF',
            borderRadius: 16,
            border: '1px solid #F2E6DC',
            boxShadow: '0 14px 32px rgba(17, 24, 39, 0.16)',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            minWidth: 210,
          }}
        >
          <a
            href={shareData.whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            style={{
              minHeight: 40,
              padding: '0 12px',
              borderRadius: 12,
              background: '#22C55E',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span aria-hidden="true">💬</span>
            <span>Compartilhar no WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => {
              void handleCopy();
              setMenuOpen(false);
            }}
            style={{
              minHeight: 40,
              padding: '0 12px',
              borderRadius: 12,
              border: '1px solid #F2E6DC',
              background: '#FFF7F2',
              color: '#111827',
              fontWeight: 700,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <span aria-hidden="true">📋</span>
            <span>{copied ? 'Link copiado!' : 'Copiar link direto'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
