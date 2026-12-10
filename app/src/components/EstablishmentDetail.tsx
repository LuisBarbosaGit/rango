import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  buildMapsDirectionsLinks,
  buildWhatsAppLink,
  formatPriceBRL,
  getOpeningStatus,
  type Establishment,
  type ReportType,
} from '@rango/shared';
import {
  PhotoLightbox,
  RatingStars,
  ReportIssueModal,
  ShareButton,
  WhatsAppFloatingButton,
} from '@rango/ui';

export interface EstablishmentDetailProps {
  establishment: Establishment;
  isFavorite: boolean;
  isLoggedIn: boolean;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onSubmitReview: (rating: number, comment: string) => Promise<void>;
  onReportIssue: (payload: { reportType: ReportType; details: string }) => Promise<void>;
  onTrackWhatsApp: (id: string) => void;
}

export const EstablishmentDetail: React.FC<EstablishmentDetailProps> = ({
  establishment,
  isFavorite,
  isLoggedIn,
  onBack,
  onToggleFavorite,
  onSubmitReview,
  onReportIssue,
  onTrackWhatsApp,
}) => {
  const miniMapRef = useRef<HTMLDivElement | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const openStatus = getOpeningStatus(establishment.opening_hours);
  const directions = buildMapsDirectionsLinks(
    establishment.latitude,
    establishment.longitude,
    `${establishment.address_line}, ${establishment.neighborhood}`,
  );
  const photos =
    establishment.photos && establishment.photos.length > 0
      ? establishment.photos
      : [
          {
            id: 'cover',
            establishment_id: establishment.id,
            image_url: establishment.cover_image_url,
            caption: establishment.name,
            sort_order: 1,
          },
        ];

  useEffect(() => {
    if (!miniMapRef.current) return;
    const map = L.map(miniMapRef.current, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView([establishment.latitude, establishment.longitude], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.circleMarker([establishment.latitude, establishment.longitude], {
      radius: 10,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#FF5A1F',
      fillOpacity: 1,
    })
      .bindPopup(establishment.name)
      .addTo(map);

    return () => {
      map.remove();
    };
  }, [establishment.id, establishment.latitude, establishment.longitude, establishment.name]);

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = comment.trim();
    if (clean.length < 2) {
      setReviewMsg('Escreva pelo menos 2 caracteres na avaliação.');
      return;
    }
    setSubmitting(true);
    setReviewMsg('');
    try {
      await onSubmitReview(rating, clean);
      setComment('');
      setReviewMsg('✅ Avaliação salva! Nota média atualizada.');
    } catch (err) {
      setReviewMsg((err as Error)?.message || 'Erro ao publicar avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ paddingBottom: 140 }}>
      {/* Top sticky back bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            minHeight: 42,
            padding: '0 14px',
            borderRadius: 999,
            border: '1px solid #F2E6DC',
            background: '#FFFFFF',
            color: '#1C1917',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          ← Voltar
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShareButton establishment={establishment} compact />

          <button
            type="button"
            onClick={() => onToggleFavorite(establishment.id)}
            style={{
              minHeight: 42,
              padding: '0 14px',
              borderRadius: 999,
              border: '1px solid #F2E6DC',
              background: isFavorite ? '#FFE4E8' : '#FFFFFF',
              color: '#E11D48',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {isFavorite ? '❤️ Favoritado' : '🤍 Favoritar'}
          </button>
        </div>
      </div>

      {/* Photos Carousel */}
      <div
        className="rango-hide-scroll"
        style={{
          display: 'flex',
          gap: 10,
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          marginBottom: 14,
        }}
      >
        {photos.map((photo, idx) => (
          <img
            key={photo.id}
            src={photo.image_url}
            alt={photo.caption || establishment.name}
            onClick={() => setLightboxIdx(idx)}
            style={{
              flex: '0 0 100%',
              height: 210,
              objectFit: 'cover',
              borderRadius: 22,
              scrollSnapAlign: 'start',
              cursor: 'zoom-in',
            }}
          />
        ))}
      </div>

      {/* Title & Description */}
      <section
        style={{
          background: '#FFFFFF',
          borderRadius: 22,
          padding: 16,
          border: '1px solid #F2E6DC',
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '4px 10px',
              borderRadius: 999,
              background: openStatus.closingSoon
                ? '#FEF3C7'
                : openStatus.isOpen
                  ? '#DCFCE7'
                  : '#FEE2E2',
              color: openStatus.closingSoon
                ? '#92400E'
                : openStatus.isOpen
                  ? '#166534'
                  : '#991B1B',
            }}
          >
            {openStatus.label}
          </span>
          <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#FF5A1F' }}>
            ⭐ {Number(establishment.avg_rating).toFixed(1)} ({establishment.review_count})
          </span>
        </div>

        <h1 style={{ margin: '10px 0 4px', fontSize: '1.35rem', fontWeight: 900 }}>
          {establishment.name}
        </h1>
        <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: '#57534E', lineHeight: 1.5 }}>
          {establishment.description}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {establishment.website_url ? (
            <a
              href={establishment.website_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '8px 12px',
                borderRadius: 12,
                background: '#FFF0E8',
                color: '#EA460B',
                fontSize: '0.8rem',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              🌐 Site Oficial
            </a>
          ) : null}
          {establishment.instagram_url ? (
            <a
              href={establishment.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '8px 12px',
                borderRadius: 12,
                background: '#FFE4E8',
                color: '#BE123C',
                fontSize: '0.8rem',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              📸 Instagram
            </a>
          ) : null}
        </div>
      </section>

      {/* Cardápio */}
      <section
        style={{
          background: '#FFFFFF',
          borderRadius: 22,
          padding: 16,
          border: '1px solid #F2E6DC',
          marginBottom: 14,
        }}
      >
        <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 900 }}>
          🍽️ Cardápio & Destaques
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(establishment.menu_items || []).map((item) => (
            <div
              key={item.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '64px 1fr auto',
                gap: 10,
                alignItems: 'center',
                paddingBottom: 10,
                borderBottom: '1px solid #F7EFE9',
              }}
            >
              <img
                src={item.image_url || establishment.cover_image_url}
                alt={item.name}
                style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{item.name}</div>
                {item.description ? (
                  <div style={{ fontSize: '0.75rem', color: '#78716C' }}>{item.description}</div>
                ) : null}
                <div style={{ fontWeight: 900, fontSize: '0.88rem', color: '#E11D48', marginTop: 4 }}>
                  {formatPriceBRL(Number(item.promo_price ?? item.price))}
                </div>
              </div>
              <a
                href={buildWhatsAppLink(
                  establishment.whatsapp_number,
                  establishment.name,
                  establishment.whatsapp_message,
                  item.name,
                  1,
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackWhatsApp(establishment.id)}
                style={{
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: '#DCFCE7',
                  color: '#166534',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Pedir no Whats
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Horários & Localização via Mapa */}
      <section
        style={{
          background: '#FFFFFF',
          borderRadius: 22,
          padding: 16,
          border: '1px solid #F2E6DC',
          marginBottom: 14,
        }}
      >
        <h2 style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 900 }}>
          📍 Onde fica & Horários
        </h2>
        <p style={{ margin: '0 0 8px', fontSize: '0.84rem', color: '#57534E', fontWeight: 600 }}>
          {establishment.address_line} — {establishment.neighborhood}, {establishment.city}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(
                `${establishment.address_line}, ${establishment.neighborhood}, ${establishment.city}`,
              );
              setCopiedAddr(true);
              window.setTimeout(() => setCopiedAddr(false), 2000);
            }}
            style={{
              minHeight: 36,
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid #EAD8CA',
              background: '#FFFBF7',
              fontSize: '0.76rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {copiedAddr ? '✅ Copiado!' : '📋 Copiar endereço'}
          </button>
          <a
            href={directions.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              minHeight: 36,
              padding: '0 12px',
              borderRadius: 10,
              background: '#FFF0E8',
              color: '#EA460B',
              fontSize: '0.76rem',
              fontWeight: 800,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            🗺️ Google Maps
          </a>
          <a
            href={directions.wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              minHeight: 36,
              padding: '0 12px',
              borderRadius: 10,
              background: '#FFE4E8',
              color: '#BE123C',
              fontSize: '0.76rem',
              fontWeight: 800,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            🚗 Waze
          </a>
        </div>

        <div
          ref={miniMapRef}
          style={{ width: '100%', height: 190, borderRadius: 16, marginBottom: 12 }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {Object.entries(establishment.opening_hours || {}).map(([day, hrs]) => (
            <div
              key={day}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.76rem',
                padding: '6px 8px',
                borderRadius: 10,
                background: '#FFFBF7',
              }}
            >
              <strong style={{ textTransform: 'uppercase', color: '#EA460B' }}>{day}</strong>
              <span>{hrs}</span>
            </div>
          ))}
        </div>

        <ReportIssueModal
          establishmentName={establishment.name}
          onSubmit={onReportIssue}
        />
      </section>

      {/* Avaliações */}
      <section
        style={{
          background: '#FFFFFF',
          borderRadius: 22,
          padding: 16,
          border: '1px solid #F2E6DC',
        }}
      >
        <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem', fontWeight: 900 }}>
          ⭐ Avaliações da Galera
        </h2>

        {isLoggedIn ? (
          <form onSubmit={handleReview} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            <RatingStars value={rating} interactive onChange={setRating} />
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Conta como foi a experiência ou o atendimento no WhatsApp..."
              rows={2}
              style={{
                padding: 10,
                borderRadius: 12,
                border: '1px solid #E7D7CB',
                fontSize: '0.85rem',
              }}
            />
            <button
              type="submit"
              disabled={submitting}
              style={{
                minHeight: 42,
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
                color: '#FFFFFF',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {submitting ? 'Enviando...' : 'Publicar avaliação'}
            </button>
            {reviewMsg ? (
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: reviewMsg.startsWith('✅') ? '#047857' : '#B91C1C' }}>
                {reviewMsg}
              </div>
            ) : null}
          </form>
        ) : (
          <p style={{ fontSize: '0.8rem', color: '#78716C', marginTop: 0 }}>
            Faça login simples na aba <strong>Conta</strong> para avaliar e favoritar locais.
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(establishment.reviews || []).map((rev) => (
            <div
              key={rev.id}
              style={{
                padding: 10,
                borderRadius: 14,
                background: '#FFFBF7',
                border: '1px solid #F2E6DC',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <strong>{rev.author_name}</strong>
                <span>{'★'.repeat(rev.rating)}</span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#57534E' }}>
                {rev.comment}
              </p>
              {rev.admin_reply ? (
                <div
                  style={{
                    marginTop: 8,
                    padding: '7px 10px',
                    borderRadius: 10,
                    background: '#FFF0E8',
                    borderLeft: '3px solid #FF5A1F',
                    fontSize: '0.76rem',
                    color: '#7C2D12',
                  }}
                >
                  <strong>💬 {rev.admin_reply_author || 'Equipe Rango'}:</strong>{' '}
                  {rev.admin_reply}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {/* Bottom-left Floating WhatsApp Button */}
      <WhatsAppFloatingButton
        whatsappNumber={establishment.whatsapp_number}
        establishmentName={establishment.name}
        customMessage={establishment.whatsapp_message}
        withBottomNavOffset
        onTrackClick={() => onTrackWhatsApp(establishment.id)}
      />

      <PhotoLightbox
        photos={photos}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
};
