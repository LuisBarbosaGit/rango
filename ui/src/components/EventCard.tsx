import React from 'react';
import type { EventItem } from '@rango/shared';

export interface EventCardProps {
  event: EventItem;
  onOpenEstablishment?: (slug: string) => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onOpenEstablishment }) => {
  const formattedDate = new Date(event.event_date).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article
      onClick={() => {
        if (event.establishment_slug && onOpenEstablishment) {
          onOpenEstablishment(event.establishment_slug);
        }
      }}
      style={{
        background: '#FFFFFF',
        borderRadius: 18,
        border: '1px solid #F2E6DC',
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: '96px 1fr',
        gap: 12,
        cursor: event.establishment_slug ? 'pointer' : 'default',
        boxShadow: '0 8px 20px -14px rgba(28,25,23,0.2)',
      }}
    >
      <img
        src={event.image_url}
        alt={event.title}
        loading="lazy"
        style={{ width: '100%', height: '100%', minHeight: 102, objectFit: 'cover' }}
      />
      <div style={{ padding: '10px 12px 10px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#FF5A1F' }}>
            📅 {formattedDate}
          </span>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              background: '#FFE4E8',
              color: '#BE123C',
              padding: '2px 8px',
              borderRadius: 999,
            }}
          >
            {event.price_label}
          </span>
        </div>
        <h4 style={{ margin: '4px 0', fontSize: '0.92rem', fontWeight: 800, color: '#1C1917' }}>
          {event.title}
        </h4>
        <p style={{ margin: 0, fontSize: '0.78rem', color: '#78716C', lineHeight: 1.35 }}>
          {event.description}
        </p>
      </div>
    </article>
  );
};
