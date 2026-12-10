import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  buildWhatsAppLink,
  calculateDistanceKm,
  DEFAULT_COORDS,
  getOpeningStatus,
  type Establishment,
} from '@rango/shared';

export interface NearbyMapProps {
  establishments: Establishment[];
  onOpenEstablishment: (est: Establishment) => void;
  onTrackWhatsApp?: (id: string) => void;
}

export const NearbyMap: React.FC<NearbyMapProps> = ({
  establishments,
  onOpenEstablishment,
  onTrackWhatsApp,
}) => {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [userPos, setUserPos] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_COORDS.latitude,
    lng: DEFAULT_COORDS.longitude,
  });
  const [selected, setSelected] = useState<Establishment | null>(
    establishments[0] || null,
  );
  const [geoStatus, setGeoStatus] = useState<string>('São Paulo (Centro)');

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGeoStatus('GPS indisponível neste navegador');
      return;
    }
    setGeoStatus('Buscando sua localização...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(next);
        setGeoStatus('Localização atual ativa');
        mapInstanceRef.current?.setView([next.lat, next.lng], 14);
      },
      () => {
        setGeoStatus('Usando localização padrão (SP)');
      },
      { timeout: 6000 },
    );
  };

  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      zoomControl: false,
    }).setView([userPos.lat, userPos.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    // User location pulse marker
    L.circleMarker([userPos.lat, userPos.lng], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#2563EB',
      fillOpacity: 1,
    })
      .bindTooltip('Você está aqui')
      .addTo(layer);

    establishments.forEach((est) => {
      const isSelected = selected?.id === est.id;
      const pinIcon = L.divIcon({
        className: 'rango-map-pin',
        html: `<div style="width:${isSelected ? 38 : 30}px;height:${isSelected ? 38 : 30}px;border-radius:999px;background:linear-gradient(135deg,#FF5A1F,#E11D48);border:2.5px solid #fff;box-shadow:0 6px 14px rgba(0,0,0,0.3);display:grid;place-items:center;color:#fff;font-weight:900;font-size:13px;">🍔</div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });

      const marker = L.marker([est.latitude, est.longitude], { icon: pinIcon }).addTo(
        layer,
      );
      marker.on('click', () => {
        setSelected(est);
        mapInstanceRef.current?.panTo([est.latitude, est.longitude]);
      });
    });
  }, [establishments, userPos, selected?.id]);

  const distanceKm = selected
    ? calculateDistanceKm(userPos.lat, userPos.lng, selected.latitude, selected.longitude)
    : null;
  const openStatus = selected ? getOpeningStatus(selected.opening_hours) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900 }}>
            Mapa do Bairro
          </h2>
          <span style={{ fontSize: '0.75rem', color: '#78716C' }}>📍 {geoStatus}</span>
        </div>
        <button
          type="button"
          onClick={locateMe}
          style={{
            minHeight: 40,
            padding: '0 14px',
            borderRadius: 999,
            border: 'none',
            background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.78rem',
            cursor: 'pointer',
          }}
        >
          Perto de mim 🎯
        </button>
      </div>

      <div
        style={{
          position: 'relative',
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid #F2E6DC',
          boxShadow: '0 14px 28px -16px rgba(28, 25, 23, 0.28)',
        }}
      >
        <div ref={mapElRef} style={{ width: '100%', height: 340 }} />

        {selected ? (
          <div
            style={{
              background: '#FFFFFF',
              padding: 12,
              borderTop: '1px solid #F2E6DC',
              display: 'grid',
              gridTemplateColumns: '74px 1fr',
              gap: 12,
              alignItems: 'center',
            }}
          >
            <img
              src={selected.cover_image_url}
              alt={selected.name}
              style={{
                width: 74,
                height: 74,
                borderRadius: 14,
                objectFit: 'cover',
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <strong style={{ fontSize: '0.94rem', color: '#1C1917' }}>
                  {selected.name}
                </strong>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#FF5A1F' }}>
                  ⭐ {Number(selected.avg_rating).toFixed(1)}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#78716C', margin: '2px 0 8px' }}>
                {openStatus?.isOpen ? '🟢 Aberto' : '🔴 Fechado'} • {selected.neighborhood}
                {distanceKm !== null ? ` • ${distanceKm.toFixed(1)} km` : ''}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => onOpenEstablishment(selected)}
                  style={{
                    flex: 1,
                    minHeight: 38,
                    borderRadius: 12,
                    border: 'none',
                    background: '#FFF0E8',
                    color: '#EA460B',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  Ver Local & Cardápio
                </button>
                <a
                  href={buildWhatsAppLink(
                    selected.whatsapp_number,
                    selected.name,
                    selected.whatsapp_message,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackWhatsApp?.(selected.id)}
                  style={{
                    minHeight: 38,
                    padding: '0 12px',
                    borderRadius: 12,
                    background: '#25D366',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
