import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import type { Category, Establishment } from '@rango/shared';
import {
  buildWhatsAppLink,
  calculateDistanceKm,
  clusterMapEstablishments,
  formatPriceTier,
  getOpeningStatus,
  resolvePresetLocation,
  sortEstablishmentsByProximity,
} from '@rango/shared';

export interface InteractiveNearbyMapProps {
  establishments: Establishment[];
  categories: Category[];
  userCoords: { latitude: number; longitude: number };
  locationLabel?: string;
  onChangeUserLocation: (
    coords: { latitude: number; longitude: number },
    label: string,
  ) => void;
  onSelectEstablishment: (est: Establishment) => void;
  onOpenWhatsApp?: (est: Establishment) => void;
  height?: number;
  defaultRadiusKm?: number;
}

const CATEGORY_ICON_EMOJI: Record<string, string> = {
  beer: '🍺',
  wine: '🍷',
  utensils: '🍽️',
  sandwich: '🍔',
  flame: '🔥',
  'ice-cream': '🍨',
};

function resolveCategoryEmoji(icon?: string | null): string {
  if (!icon) return '🍽️';
  return CATEGORY_ICON_EMOJI[icon.trim().toLowerCase()] ?? icon;
}

function createCategorySvgPin(
  icon: string,
  color: string,
  selected: boolean,
): L.DivIcon {
  const safeIcon = resolveCategoryEmoji(icon).slice(0, 4);
  const size = selected ? 44 : 38;
  const ring = selected
    ? `<circle cx="20" cy="18" r="17" fill="none" stroke="#FFFFFF" stroke-width="3" />`
    : '';
  const html = `
    <div style="position:relative;width:${size}px;height:${size + 8}px;filter:drop-shadow(0 6px 10px rgba(17,24,39,0.28));">
      <svg viewBox="0 0 40 48" width="${size}" height="${size + 8}" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 46C20 46 36 30.5 36 18C36 9.163 28.837 2 20 2C11.163 2 4 9.163 4 18C4 30.5 20 46 20 46Z" fill="${color}" stroke="#FFFFFF" stroke-width="2.5"/>
        ${ring}
      </svg>
      <span style="position:absolute;top:${selected ? 9 : 7}px;left:0;right:0;text-align:center;font-size:${selected ? 18 : 15}px;line-height:1;">${safeIcon}</span>
    </div>
  `;

  return L.divIcon({
    className: 'rango-svg-pin',
    html,
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 6],
  });
}

function createClusterPin(count: number): L.DivIcon {
  return L.divIcon({
    className: 'rango-cluster-pin',
    html: `
      <div style="width:42px;height:42px;border-radius:999px;background:linear-gradient(135deg,#FF5A1F,#E11D48);color:#FFFFFF;border:3px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;box-shadow:0 8px 18px rgba(225,29,72,0.38);">
        ${count}
      </div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });
}

export function InteractiveNearbyMap({
  establishments,
  categories,
  userCoords,
  locationLabel = 'Sua região',
  onChangeUserLocation,
  onSelectEstablishment,
  onOpenWhatsApp,
  height = 430,
  defaultRadiusKm = 8,
}: InteractiveNearbyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragStateRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    scrollLeft: number;
  }>({ dragging: false, moved: false, startX: 0, scrollLeft: 0 });
  const scrollSyncTimerRef = useRef<number | null>(null);

  const [radiusKm, setRadiusKm] = useState(defaultRadiusKm);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [mapZoom, setMapZoom] = useState(13);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [locationQuery, setLocationQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<string | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of categories) map.set(cat.id, cat);
    return map;
  }, [categories]);

  const nearbyEstablishments = useMemo(() => {
    const sorted = sortEstablishmentsByProximity(establishments, userCoords);
    return sorted.filter((est) => {
      const dist = calculateDistanceKm(
        userCoords.latitude,
        userCoords.longitude,
        est.latitude,
        est.longitude,
      );
      if (dist > radiusKm) return false;
      if (openNowOnly && !getOpeningStatus(est.opening_hours).isOpen) return false;
      if (selectedCategoryId && est.category_id !== selectedCategoryId) return false;
      return true;
    });
  }, [establishments, userCoords, radiusKm, openNowOnly, selectedCategoryId]);

  const activeIndex = useMemo(() => {
    if (nearbyEstablishments.length === 0) return -1;
    if (!selectedId) return 0;
    const idx = nearbyEstablishments.findIndex((item) => item.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [nearbyEstablishments, selectedId]);

  const activeEstablishment =
    activeIndex >= 0 ? nearbyEstablishments[activeIndex] : null;

  // Initialize Leaflet map instance
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [userCoords.latitude, userCoords.longitude],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    map.on('zoomend', () => {
      setMapZoom(map.getZoom());
    });

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Re-center map smoothly when user coordinates change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([userCoords.latitude, userCoords.longitude], map.getZoom(), {
      animate: true,
    });
  }, [userCoords.latitude, userCoords.longitude]);

  // Render radius circle, user pin, clusters & category SVG pins
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // Radius circle
    L.circle([userCoords.latitude, userCoords.longitude], {
      radius: radiusKm * 1000,
      color: '#FF5A1F',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#FF5A1F',
      fillOpacity: 0.06,
    }).addTo(layerGroup);

    // User location marker
    const userIcon = L.divIcon({
      className: 'rango-user-pin',
      html: `<div style="width:18px;height:18px;border-radius:999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(37,99,235,0.22);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([userCoords.latitude, userCoords.longitude], {
      icon: userIcon,
      zIndexOffset: 900,
    }).addTo(layerGroup);

    const clustered = clusterMapEstablishments(nearbyEstablishments, mapZoom);

    for (const item of clustered) {
      if (item.kind === 'cluster') {
        const marker = L.marker([item.latitude, item.longitude], {
          icon: createClusterPin(item.count),
          zIndexOffset: 600,
        }).addTo(layerGroup);

        marker.on('click', () => {
          map.setView([item.latitude, item.longitude], Math.min(16, mapZoom + 2), {
            animate: true,
          });
        });
        continue;
      }

      const est = item.establishment;
      const cat = est.category_id ? categoryMap.get(est.category_id) : undefined;
      const isSelected = activeEstablishment?.id === est.id;
      const status = getOpeningStatus(est.opening_hours);
      const pinColor = isSelected
        ? '#E11D48'
        : !status.isOpen
          ? '#6B7280'
          : est.is_featured
            ? '#E11D48'
            : '#FF5A1F';

      const marker = L.marker([est.latitude, est.longitude], {
        icon: createCategorySvgPin(cat?.icon ?? '🍽️', pinColor, isSelected),
        zIndexOffset: isSelected ? 800 : 400,
      }).addTo(layerGroup);

      marker.on('click', () => {
        setSelectedId(est.id);
        map.panTo([est.latitude, est.longitude], { animate: true });
        scrollCardToId(est.id);
      });
    }
  }, [
    nearbyEstablishments,
    userCoords,
    radiusKm,
    mapZoom,
    categoryMap,
    activeEstablishment?.id,
  ]);

  const requestGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationFeedback(
        'Seu navegador não suporta GPS automático. Digite seu bairro ou CEP acima.',
      );
      return;
    }

    setLocating(true);
    setLocationFeedback(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChangeUserLocation(
          {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          },
          'Perto de você (GPS)',
        );
        setLocationFeedback('Localização atualizada via GPS!');
      },
      (err) => {
        setLocating(false);
        const denied = err.code === err.PERMISSION_DENIED;
        setLocationFeedback(
          denied
            ? 'Permissão de localização recusada — busque por CEP ou bairro manualmente.'
            : 'Não foi possível obter o GPS agora — busque por CEP ou bairro manualmente.',
        );
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 },
    );
  };

  const handleManualLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = locationQuery.trim();
    if (!raw) return;

    setLocating(true);
    setLocationFeedback(null);

    const cleanDigits = raw.replace(/\D/g, '');
    // Try ViaCEP + Nominatim for full 8-digit Brazilian CEP when online
    if (cleanDigits.length === 8) {
      try {
        const viaCepRes = await fetch(`https://viacep.com.br/ws/${cleanDigits}/json/`);
        if (viaCepRes.ok) {
          const viaCep = (await viaCepRes.json()) as {
            erro?: boolean;
            logradouro?: string;
            bairro?: string;
            localidade?: string;
            uf?: string;
          };
          if (!viaCep.erro && (viaCep.bairro || viaCep.localidade)) {
            const addr = [viaCep.logradouro, viaCep.bairro, viaCep.localidade, viaCep.uf, 'Brasil']
              .filter(Boolean)
              .join(', ');
            const nomRes = await fetch(
              `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(addr)}`,
            );
            if (nomRes.ok) {
              const places = (await nomRes.json()) as Array<{ lat: string; lon: string }>;
              if (places[0]) {
                const label = `${viaCep.bairro || viaCep.localidade} (${cleanDigits.slice(0, 5)}-${cleanDigits.slice(5)})`;
                onChangeUserLocation(
                  { latitude: Number(places[0].lat), longitude: Number(places[0].lon) },
                  label,
                );
                setLocationFeedback(`Mapa centralizado em ${label}`);
                setLocating(false);
                return;
              }
            }
          }
        }
      } catch {
        // Offline or rate-limited: fall through to local preset resolver
      }
    }

    // Check fast local CEP/neighborhood presets
    const preset = resolvePresetLocation(raw);
    if (preset) {
      onChangeUserLocation(
        { latitude: preset.latitude, longitude: preset.longitude },
        preset.label,
      );
      setLocationFeedback(`Mapa centralizado em ${preset.label}`);
      setLocating(false);
      return;
    }

    // Try Nominatim geocoding for arbitrary Brazilian neighborhood/street
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=br&limit=1&q=${encodeURIComponent(raw)}`,
      );
      if (nomRes.ok) {
        const places = (await nomRes.json()) as Array<{
          lat: string;
          lon: string;
          display_name?: string;
        }>;
        if (places[0]) {
          const shortLabel = places[0].display_name?.split(',').slice(0, 2).join(', ') || raw;
          onChangeUserLocation(
            { latitude: Number(places[0].lat), longitude: Number(places[0].lon) },
            shortLabel,
          );
          setLocationFeedback(`Mapa centralizado em ${shortLabel}`);
          setLocating(false);
          return;
        }
      }
    } catch {
      // Ignore network errors and show gentle prompt
    }

    setLocating(false);
    setLocationFeedback(
      'Região não localizada. Tente Pinheiros, Vila Mariana, Mooca, Centro ou um CEP.',
    );
  };

  const scrollCardToId = (id: string) => {
    const el = cardRefs.current.get(id);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const stepSelection = (delta: -1 | 1) => {
    if (nearbyEstablishments.length === 0) return;
    const nextIdx =
      (activeIndex + delta + nearbyEstablishments.length) % nearbyEstablishments.length;
    const target = nearbyEstablishments[nextIdx];
    setSelectedId(target.id);
    scrollCardToId(target.id);
    mapRef.current?.panTo([target.latitude, target.longitude], { animate: true });
  };

  const handleCarouselScroll = () => {
    const scroller = carouselRef.current;
    if (!scroller || nearbyEstablishments.length === 0) return;
    if (scrollSyncTimerRef.current) {
      window.clearTimeout(scrollSyncTimerRef.current);
    }
    scrollSyncTimerRef.current = window.setTimeout(() => {
      const scrollerRect = scroller.getBoundingClientRect();
      const centerX = scrollerRect.left + scrollerRect.width / 2;
      let closestId: string | null = null;
      let minDist = Infinity;

      for (const est of nearbyEstablishments) {
        const cardEl = cardRefs.current.get(est.id);
        if (!cardEl) continue;
        const rect = cardEl.getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const d = Math.abs(cardCenter - centerX);
        if (d < minDist) {
          minDist = d;
          closestId = est.id;
        }
      }

      if (closestId && closestId !== activeEstablishment?.id) {
        const found = nearbyEstablishments.find((e) => e.id === closestId);
        if (found) {
          setSelectedId(found.id);
          mapRef.current?.panTo([found.latitude, found.longitude], { animate: true });
        }
      }
    }, 90);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = carouselRef.current;
    if (!el) return;
    dragStateRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return;
    const el = carouselRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) dragStateRef.current.moved = true;
    el.scrollLeft = dragStateRef.current.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  return (
    <section
      aria-label="Mapa interativo de estabelecimentos próximos"
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      {/* Controls Card: Geolocation + Manual CEP/Neighborhood + Radius Slider */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: 20,
          border: '1px solid #F2E6DC',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          boxShadow: '0 4px 16px rgba(17, 24, 39, 0.04)',
        }}
      >
        <form
          onSubmit={(e) => void handleManualLocationSearch(e)}
          style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            placeholder="Bairro ou CEP (ex: Pinheiros, 05422)"
            aria-label="Buscar localização por bairro ou CEP"
            style={{
              flex: '1 1 180px',
              minHeight: 42,
              borderRadius: 12,
              border: '1px solid #F2E6DC',
              background: '#FFF7F2',
              padding: '0 12px',
              fontSize: 13.5,
              color: '#111827',
            }}
          />
          <button
            type="submit"
            disabled={locating}
            style={{
              minHeight: 42,
              padding: '0 14px',
              borderRadius: 12,
              border: 'none',
              background: '#111827',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              cursor: locating ? 'wait' : 'pointer',
            }}
          >
            {locating ? 'Buscando...' : 'Ir'}
          </button>
          <button
            type="button"
            onClick={requestGpsLocation}
            disabled={locating}
            style={{
              minHeight: 42,
              padding: '0 14px',
              borderRadius: 12,
              border: 'none',
              background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              cursor: locating ? 'wait' : 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            📍 Perto de mim
          </button>
        </form>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: 12.5,
          }}
        >
          <span style={{ fontWeight: 700, color: '#111827' }}>
            📌 {locationLabel}{' '}
            <span style={{ color: '#6B7280', fontWeight: 600 }}>
              • {nearbyEstablishments.length} locais no raio
            </span>
          </span>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              color: '#E11D48',
            }}
          >
            <span>Raio: {radiusKm} km</span>
            <input
              type="range"
              min={1}
              max={25}
              step={1}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              aria-label="Raio de busca em quilômetros"
              style={{ accentColor: '#FF5A1F', width: 110, cursor: 'pointer' }}
            />
          </label>
        </div>

        {locationFeedback ? (
          <div
            role="status"
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: locationFeedback.includes('recusada') || locationFeedback.includes('não')
                ? '#B91C1C'
                : '#047857',
              background: locationFeedback.includes('recusada') || locationFeedback.includes('não')
                ? '#FEF2F2'
                : '#ECFDF5',
              padding: '6px 10px',
              borderRadius: 10,
            }}
          >
            {locationFeedback}
          </div>
        ) : null}
      </div>

      {/* Interactive Map Canvas + Overlaid Filter Pills + Swipeable Bottom Sheet */}
      <div
        style={{
          position: 'relative',
          height,
          borderRadius: 24,
          overflow: 'hidden',
          border: '1px solid #F2E6DC',
          boxShadow: '0 10px 28px rgba(17, 24, 39, 0.08)',
          background: '#F3EDE6',
        }}
      >
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        {/* Overlaid Category + "Aberto agora" Pills */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 52,
            right: 10,
            zIndex: 500,
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            paddingBottom: 4,
            scrollbarWidth: 'none',
          }}
        >
          <button
            type="button"
            onClick={() => setOpenNowOnly((prev) => !prev)}
            style={{
              minHeight: 34,
              padding: '0 12px',
              borderRadius: 999,
              border: openNowOnly ? 'none' : '1px solid rgba(242,230,220,0.9)',
              background: openNowOnly ? '#10B981' : 'rgba(255,255,255,0.95)',
              color: openNowOnly ? '#FFFFFF' : '#111827',
              fontWeight: 800,
              fontSize: 12,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(17,24,39,0.12)',
            }}
          >
            🟢 Aberto agora
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            style={{
              minHeight: 34,
              padding: '0 12px',
              borderRadius: 999,
              border: !selectedCategoryId ? 'none' : '1px solid rgba(242,230,220,0.9)',
              background: !selectedCategoryId
                ? 'linear-gradient(135deg, #FF5A1F, #E11D48)'
                : 'rgba(255,255,255,0.95)',
              color: !selectedCategoryId ? '#FFFFFF' : '#111827',
              fontWeight: 800,
              fontSize: 12,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(17,24,39,0.12)',
            }}
          >
            Todos
          </button>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(active ? null : cat.id)}
                style={{
                  minHeight: 34,
                  padding: '0 12px',
                  borderRadius: 999,
                  border: active ? 'none' : '1px solid rgba(242,230,220,0.9)',
                  background: active
                    ? 'linear-gradient(135deg, #FF5A1F, #E11D48)'
                    : 'rgba(255,255,255,0.95)',
                  color: active ? '#FFFFFF' : '#111827',
                  fontWeight: 700,
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  boxShadow: '0 4px 10px rgba(17,24,39,0.12)',
                }}
              >
                {resolveCategoryEmoji(cat.icon)} {cat.name}
              </button>
            );
          })}
        </div>

        {/* Empty Radius State */}
        {nearbyEstablishments.length === 0 ? (
          <div
            style={{
              position: 'absolute',
              left: 14,
              right: 14,
              bottom: 14,
              zIndex: 550,
              background: '#FFFFFF',
              borderRadius: 18,
              padding: 14,
              border: '1px solid #F2E6DC',
              boxShadow: '0 12px 28px rgba(17,24,39,0.18)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 13, color: '#374151', fontWeight: 600 }}>
              Nenhum local encontrado nesse filtro dentro de {radiusKm} km.
            </div>
            <button
              type="button"
              onClick={() => {
                setRadiusKm(25);
                setOpenNowOnly(false);
                setSelectedCategoryId(null);
              }}
              style={{
                minHeight: 38,
                padding: '0 12px',
                borderRadius: 12,
                border: 'none',
                background: '#FF5A1F',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 12.5,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Ampliar filtros
            </button>
          </div>
        ) : null}

      </div>

      {/* Horizontal Draggable Establishments Carousel */}
      {nearbyEstablishments.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 4px',
              fontSize: 12,
              fontWeight: 800,
              color: '#9A3412',
            }}
          >
            <span>
              Arraste para o lado • {Math.max(1, activeIndex + 1)} de {nearbyEstablishments.length}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => stepSelection(-1)}
                aria-label="Estabelecimento anterior no mapa"
                style={{
                  width: 34,
                  height: 30,
                  borderRadius: 10,
                  border: '1px solid #F2E6DC',
                  background: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => stepSelection(1)}
                aria-label="Próximo estabelecimento no mapa"
                style={{
                  width: 34,
                  height: 30,
                  borderRadius: 10,
                  border: '1px solid #F2E6DC',
                  background: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ›
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="rango-hide-scroll"
            style={{
              display: 'flex',
              gap: 10,
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              padding: '4px 2px 8px',
              cursor: 'grab',
              userSelect: 'none',
            }}
          >
            {nearbyEstablishments.map((est) => {
              const isSelected = activeEstablishment?.id === est.id;
              const openInfo = getOpeningStatus(est.opening_hours);
              const distKm = calculateDistanceKm(
                userCoords.latitude,
                userCoords.longitude,
                est.latitude,
                est.longitude,
              ).toFixed(1);

              return (
                <div
                  key={est.id}
                  ref={(node) => {
                    if (node) cardRefs.current.set(est.id, node);
                    else cardRefs.current.delete(est.id);
                  }}
                  onClick={() => {
                    if (dragStateRef.current.moved) return;
                    setSelectedId(est.id);
                    mapRef.current?.panTo([est.latitude, est.longitude], { animate: true });
                  }}
                  style={{
                    flex: '0 0 84%',
                    maxWidth: 340,
                    scrollSnapAlign: 'center',
                    background: '#FFFFFF',
                    borderRadius: 20,
                    padding: 12,
                    border: isSelected ? '2px solid #FF5A1F' : '1px solid #F2E6DC',
                    boxShadow: isSelected
                      ? '0 12px 26px -10px rgba(255, 90, 31, 0.35)'
                      : '0 6px 16px -10px rgba(17, 24, 39, 0.16)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <img
                      src={est.cover_image_url}
                      alt={est.name}
                      draggable={false}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 14,
                        objectFit: 'cover',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: 14.5,
                          color: '#111827',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {est.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                        📍 {distKm} km • {est.neighborhood} • ★ {est.avg_rating.toFixed(1)} •{' '}
                        {formatPriceTier(est.price_tier)}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: openInfo.isOpen ? '#047857' : '#B91C1C',
                          marginTop: 3,
                        }}
                      >
                        {openInfo.label}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <a
                      href={buildWhatsAppLink(
                        est.whatsapp_number,
                        est.name,
                        est.whatsapp_message,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenWhatsApp?.(est);
                      }}
                      style={{
                        flex: 1,
                        minHeight: 40,
                        borderRadius: 12,
                        background: '#22C55E',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: 13,
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      💬 WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEstablishment(est);
                      }}
                      style={{
                        flex: 1,
                        minHeight: 40,
                        borderRadius: 12,
                        border: 'none',
                        background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: 13,
                        cursor: 'pointer',
                      }}
                    >
                      Ver detalhes →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
