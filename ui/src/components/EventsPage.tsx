import React, { useMemo, useState } from 'react';
import type { AdPlacement, EventItem } from '@rango/shared';
import { AdBannerSlot } from './AdBannerSlot';

export interface EventsPageProps {
  events: EventItem[];
  ad?: AdPlacement;
  onOpenEstablishment?: (slug: string) => void;
  onBack?: () => void;
}

type EventDateFilter = 'all' | 'today' | 'weekend' | 'free';

function matchesFilter(ev: EventItem, filter: EventDateFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'free') {
    const label = (ev.price_label || '').toLowerCase();
    return label.includes('gratuit') || label.includes('free') || label.includes('r$ 0');
  }

  const dt = new Date(ev.event_date);
  if (Number.isNaN(dt.getTime())) return true;
  const now = new Date();

  if (filter === 'today') {
    return (
      dt.getFullYear() === now.getFullYear() &&
      dt.getMonth() === now.getMonth() &&
      dt.getDate() === now.getDate()
    );
  }

  if (filter === 'weekend') {
    const day = dt.getDay();
    return day === 0 || day === 5 || day === 6;
  }

  return true;
}

export const EventsPage: React.FC<EventsPageProps> = ({
  events,
  ad,
  onOpenEstablishment,
  onBack,
}) => {
  const [filter, setFilter] = useState<EventDateFilter>('all');
  const [query, setQuery] = useState('');

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (!matchesFilter(ev, filter)) return false;
      if (!q) return true;
      return `${ev.title} ${ev.description} ${ev.establishment_name || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [events, filter, query]);

  const handleShareEvent = async (ev: EventItem) => {
    const dateStr = new Date(ev.event_date).toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    const shareText = `🎉 ${ev.title} (${dateStr}) — ${ev.price_label}. Vi na Agenda do Bairro do Rango!`;
    const url =
      typeof window !== 'undefined'
        ? ev.establishment_slug
          ? `${window.location.origin}/?local=${encodeURIComponent(ev.establishment_slug)}`
          : window.location.origin
        : 'https://rango-app-gilt.vercel.app';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: ev.title, text: shareText, url });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    if (typeof window !== 'undefined') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`,
        '_blank',
        'noopener,noreferrer',
      );
    }
  };

  return (
    <section
      aria-label="Agenda de Eventos do Bairro"
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              style={{
                minHeight: 38,
                padding: '0 14px',
                borderRadius: 999,
                border: '1px solid #EAD8CA',
                background: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
                marginBottom: 10,
              }}
            >
              ← Voltar para início
            </button>
          ) : null}
          <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 900, color: '#1C1917' }}>
            🎉 Eventos & Agenda do Bairro
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#78716C' }}>
            Rodas de samba, feirinhas, promoções de happy hour e noites ao vivo perto de você.
          </p>
        </div>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar show, feirinha, happy hour ou bar..."
        aria-label="Buscar eventos do bairro"
        style={{
          minHeight: 44,
          padding: '0 14px',
          borderRadius: 14,
          border: '1px solid #EAD8CA',
          background: '#FFFFFF',
          fontSize: '0.88rem',
        }}
      />

      <div className="rango-hide-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
        {(
          [
            ['all', `Todos (${events.length})`],
            ['today', 'Hoje'],
            ['weekend', 'Fim de Semana'],
            ['free', 'Gratuito'],
          ] as const
        ).map(([key, label]) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              style={{
                flex: '0 0 auto',
                minHeight: 36,
                padding: '0 14px',
                borderRadius: 999,
                border: active ? 'none' : '1px solid #EAD8CA',
                background: active
                  ? 'linear-gradient(135deg, #FF5A1F, #E11D48)'
                  : '#FFFFFF',
                color: active ? '#FFFFFF' : '#1C1917',
                fontWeight: 800,
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {filteredEvents.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 18,
            padding: 18,
            border: '1px solid #F2E6DC',
            color: '#78716C',
            fontSize: '0.86rem',
          }}
        >
          Nenhum evento encontrado com esse filtro agora.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 14,
          }}
        >
          {filteredEvents.map((ev) => {
            const formattedDate = new Date(ev.event_date).toLocaleDateString('pt-BR', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <article
                key={ev.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 20,
                  border: '1px solid #F2E6DC',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 10px 24px -14px rgba(28, 25, 23, 0.2)',
                }}
              >
                <div style={{ position: 'relative', height: 150 }}>
                  <img
                    src={ev.image_url}
                    alt={ev.title}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.94)',
                      color: '#BE123C',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                    }}
                  >
                    {ev.price_label}
                  </span>
                </div>

                <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#FF5A1F' }}>
                    📅 {formattedDate}
                  </span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 900, color: '#1C1917' }}>
                    {ev.title}
                  </h3>
                  {ev.establishment_name ? (
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9A3412' }}>
                      📍 {ev.establishment_name}
                    </span>
                  ) : null}
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#57534E', lineHeight: 1.4, flex: 1 }}>
                    {ev.description}
                  </p>

                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    {ev.establishment_slug && onOpenEstablishment ? (
                      <button
                        type="button"
                        onClick={() => onOpenEstablishment(ev.establishment_slug!)}
                        style={{
                          flex: 1,
                          minHeight: 38,
                          borderRadius: 12,
                          border: 'none',
                          background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Ver local →
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleShareEvent(ev)}
                      style={{
                        minHeight: 38,
                        padding: '0 12px',
                        borderRadius: 12,
                        border: '1px solid #EAD8CA',
                        background: '#FFFBF7',
                        color: '#1C1917',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                      }}
                    >
                      Compartilhar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {ad ? <AdBannerSlot ad={ad} compact /> : null}
    </section>
  );
};
