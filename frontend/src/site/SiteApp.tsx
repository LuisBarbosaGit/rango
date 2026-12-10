import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  buildMapsDirectionsLinks,
  buildWhatsAppLink,
  calculateDistanceKm,
  DEFAULT_COORDS,
  FALLBACK_HOME_FEED,
  formatPriceBRL,
  getOpeningStatus,
  type CommunityMessage,
  type Establishment,
  type HomeFeedPayload,
  type MenuItem,
} from '@rango/shared';
import {
  AdBannerSlot,
  AnimatedBannerCarousel,
  CategoryCard,
  EstablishmentCard,
  EventCard,
  PhotoLightbox,
  ProductRecommendationCard,
  RangoLogo,
  RangoSkeleton,
  RatingStars,
  WhatsAppFloatingButton,
} from '@rango/ui';
import {
  askSiteAi,
  fetchSiteCommunityMessages,
  fetchSiteEstablishmentDetail,
  fetchSiteHome,
  searchSiteEstablishments,
  supabase,
  trackSiteWhatsAppClick,
} from '../services/client';

export const SiteApp: React.FC = () => {
  const [feed, setFeed] = useState<HomeFeedPayload>(FALLBACK_HOME_FEED);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Establishment[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedEst, setSelectedEst] = useState<Establishment | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [mapPinEst, setMapPinEst] = useState<Establishment | null>(
    FALLBACK_HOME_FEED.allEstablishments[0],
  );
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_COORDS.latitude,
    lng: DEFAULT_COORDS.longitude,
  });

  // Auth, Favorites, AI & Local Chat
  const [user, setUser] = useState<any>(null);
  const [authModal, setAuthModal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [neighborhood, setNeighborhood] = useState('Centro');
  const [authMsg, setAuthMsg] = useState('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const [aiModal, setAiModal] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiSlugs, setAiSlugs] = useState<string[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [communityMsgs, setCommunityMsgs] = useState<CommunityMessage[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const detailMapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchSiteHome()
      .then((data) => {
        setFeed(data);
        if (data.allEstablishments[0]) setMapPinEst(data.allEstablishments[0]);
      })
      .finally(() => setLoadingFeed(false));
    fetchSiteCommunityMessages().then(setCommunityMsgs);

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      if (data.session?.user) {
        loadFavs(data.session.user.id);
        loadProfile(data.session.user);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        loadFavs(session.user.id);
        loadProfile(session.user);
      } else {
        setFavoriteIds([]);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const loadProfile = async (authUser: any) => {
    const fallbackName =
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      authUser.email?.split('@')[0] ||
      '';
    const { data } = await supabase
      .from('profiles')
      .select('display_name, neighborhood')
      .eq('id', authUser.id)
      .maybeSingle();
    setDisplayName(data?.display_name || fallbackName);
    if (data?.neighborhood) setNeighborhood(data.neighborhood);
  };

  const loadFavs = async (uid: string) => {
    const { data } = await supabase
      .from('favorites')
      .select('establishment_id')
      .eq('user_id', uid);
    if (data) setFavoriteIds(data.map((x: any) => x.establishment_id));
  };

  // Interactive Nearby Map
  useEffect(() => {
    if (selectedEst || !mapContainerRef.current) return;
    const map = L.map(mapContainerRef.current).setView(
      [userCoords.lat, userCoords.lng],
      13,
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    feed.allEstablishments.forEach((est) => {
      const icon = L.divIcon({
        className: 'rango-site-pin',
        html: `<div style="width:32px;height:32px;border-radius:999px;background:linear-gradient(135deg,#FF5A1F,#E11D48);border:2px solid #fff;display:grid;place-items:center;color:#fff;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,0.3)">🍔</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      const marker = L.marker([est.latitude, est.longitude], { icon }).addTo(map);
      marker.on('click', () => setMapPinEst(est));
    });

    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [feed.allEstablishments, selectedEst, userCoords.lat, userCoords.lng]);

  // Detail Mini-Map
  useEffect(() => {
    if (!selectedEst || !detailMapRef.current) return;
    const map = L.map(detailMapRef.current, { scrollWheelZoom: false }).setView(
      [selectedEst.latitude, selectedEst.longitude],
      15,
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    L.circleMarker([selectedEst.latitude, selectedEst.longitude], {
      radius: 10,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#FF5A1F',
      fillOpacity: 1,
    }).addTo(map);
    return () => {
      map.remove();
    };
  }, [selectedEst]);

  const openEstablishment = async (est: Establishment) => {
    setSelectedEst(est);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const full = await fetchSiteEstablishmentDetail(est.slug, est);
    setSelectedEst(full);
  };

  const openFromProduct = (item: MenuItem) => {
    const found = feed.allEstablishments.find(
      (e) => e.id === item.establishment_id || e.slug === item.establishment_slug,
    );
    if (found) openEstablishment(found);
  };

  const toggleFavorite = async (id: string) => {
    if (!user) {
      setAuthModal(true);
      return;
    }
    const has = favoriteIds.includes(id);
    if (has) {
      setFavoriteIds((p) => p.filter((x) => x !== id));
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('establishment_id', id);
    } else {
      setFavoriteIds((p) => [...p, id]);
      await supabase.from('favorites').insert({ user_id: user.id, establishment_id: id });
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    setAiBusy(true);
    try {
      const res = await askSiteAi({ message: aiInput }, feed.allEstablishments);
      setAiReply(res.reply);
      setAiSlugs(res.recommendedSlugs);
    } finally {
      setAiBusy(false);
    }
  };

  useEffect(() => {
    const clean = search.trim();
    if (clean.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = window.setTimeout(() => {
      searchSiteEstablishments(clean).then((rows) => {
        if (rows) setSearchResults(rows);
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const filtered = useMemo(() => {
    const base = searchResults ?? feed.allEstablishments;
    return base.filter((e) => {
      if (selectedCategory && e.category_slug !== selectedCategory) return false;
      if (!searchResults && search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          e.name.toLowerCase().includes(q) ||
          e.short_description.toLowerCase().includes(q) ||
          e.neighborhood.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [feed.allEstablishments, searchResults, selectedCategory, search]);

  return (
    <div style={{ minHeight: '100vh', background: '#FFFBF7' }}>
      {/* Top Navbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 900,
          background: 'rgba(255,251,247,0.94)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #F2E6DC',
        }}
      >
        <div
          style={{
            maxWidth: 1180,
            margin: '0 auto',
            padding: '12px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            onClick={() => setSelectedEst(null)}
            style={{ cursor: 'pointer' }}
          >
            <RangoLogo subtitle="Hub Local • WhatsApp Direto" />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setAiModal(true)}
              style={{
                minHeight: 40,
                padding: '0 14px',
                borderRadius: 999,
                border: 'none',
                background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              ✨ Recomendar com IA
            </button>
            <a
              href="#mapa-rango"
              onClick={() => setSelectedEst(null)}
              style={{
                padding: '9px 12px',
                borderRadius: 999,
                background: '#FFF0E8',
                color: '#EA460B',
                fontWeight: 800,
                fontSize: '0.82rem',
                textDecoration: 'none',
              }}
            >
              🗺️ Mapa
            </a>
            <button
              type="button"
              onClick={() => setAuthModal(true)}
              style={{
                minHeight: 40,
                padding: '0 14px',
                borderRadius: 999,
                border: '1px solid #EAD8CA',
                background: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              {user ? `👤 ${user.email.split('@')[0]}` : 'Entrar'}
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '18px 16px 80px' }}>
        {selectedEst ? (
          <div>
            <button
              type="button"
              onClick={() => setSelectedEst(null)}
              style={{
                minHeight: 42,
                padding: '0 16px',
                borderRadius: 999,
                border: '1px solid #EAD8CA',
                background: '#FFFFFF',
                fontWeight: 800,
                cursor: 'pointer',
                marginBottom: 16,
              }}
            >
              ← Voltar para todos os locais
            </button>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 20,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <img
                  src={selectedEst.cover_image_url}
                  alt={selectedEst.name}
                  onClick={() => setLightboxIdx(0)}
                  style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 24, cursor: 'zoom-in' }}
                />

                <div
                  style={{
                    background: '#FFFFFF',
                    padding: 18,
                    borderRadius: 22,
                    border: '1px solid #F2E6DC',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {(() => {
                      const st = getOpeningStatus(selectedEst.opening_hours);
                      return (
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: st.closingSoon ? '#FEF3C7' : st.isOpen ? '#DCFCE7' : '#FEE2E2',
                            color: st.closingSoon ? '#92400E' : st.isOpen ? '#166534' : '#991B1B',
                          }}
                        >
                          {st.label}
                        </span>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => toggleFavorite(selectedEst.id)}
                      style={{
                        border: 'none',
                        background: '#FFF0E8',
                        borderRadius: 999,
                        padding: '6px 12px',
                        cursor: 'pointer',
                        fontWeight: 800,
                      }}
                    >
                      {favoriteIds.includes(selectedEst.id) ? '❤️ Favorito' : '🤍 Favoritar'}
                    </button>
                  </div>
                  <h1 style={{ margin: '8px 0 6px', fontSize: '1.65rem', fontWeight: 900 }}>
                    {selectedEst.name}
                  </h1>
                  <p style={{ margin: '0 0 12px', color: '#57534E', lineHeight: 1.5 }}>
                    {selectedEst.description}
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {selectedEst.website_url ? (
                      <a
                        href={selectedEst.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '8px 14px',
                          borderRadius: 12,
                          background: '#FFF0E8',
                          color: '#EA460B',
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        🌐 Site do Local
                      </a>
                    ) : null}
                    {selectedEst.instagram_url ? (
                      <a
                        href={selectedEst.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: '8px 14px',
                          borderRadius: 12,
                          background: '#FFE4E8',
                          color: '#BE123C',
                          fontWeight: 800,
                          textDecoration: 'none',
                        }}
                      >
                        📸 Instagram
                      </a>
                    ) : null}
                  </div>
                </div>

                {/* Cardápio */}
                <div
                  style={{
                    background: '#FFFFFF',
                    padding: 18,
                    borderRadius: 22,
                    border: '1px solid #F2E6DC',
                  }}
                >
                  <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem', fontWeight: 900 }}>
                    🍽️ Cardápio
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(selectedEst.menu_items || []).map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          paddingBottom: 10,
                          borderBottom: '1px solid #F5EBE2',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800 }}>{item.name}</div>
                          <div style={{ fontSize: '0.8rem', color: '#78716C' }}>{item.description}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ color: '#E11D48' }}>
                            {formatPriceBRL(Number(item.promo_price ?? item.price))}
                          </strong>
                          <a
                            href={buildWhatsAppLink(
                              selectedEst.whatsapp_number,
                              selectedEst.name,
                              selectedEst.whatsapp_message,
                              item.name,
                              1,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackSiteWhatsAppClick(selectedEst.id)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: 10,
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
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Mapa & Horários */}
                <div
                  style={{
                    background: '#FFFFFF',
                    padding: 18,
                    borderRadius: 22,
                    border: '1px solid #F2E6DC',
                  }}
                >
                  <h2 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 900 }}>
                    📍 Localização & Horários
                  </h2>
                  <p style={{ margin: '0 0 8px', fontSize: '0.86rem', color: '#57534E' }}>
                    {selectedEst.address_line} — {selectedEst.neighborhood}, {selectedEst.city}
                  </p>
                  {(() => {
                    const dir = buildMapsDirectionsLinks(
                      selectedEst.latitude,
                      selectedEst.longitude,
                      `${selectedEst.address_line}, ${selectedEst.neighborhood}`,
                    );
                    return (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              `${selectedEst.address_line}, ${selectedEst.neighborhood}, ${selectedEst.city}`,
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
                          href={dir.googleMapsUrl}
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
                          href={dir.wazeUrl}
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
                    );
                  })()}
                  <div ref={detailMapRef} style={{ width: '100%', height: 220, borderRadius: 16, marginBottom: 12 }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {Object.entries(selectedEst.opening_hours || {}).map(([d, h]) => (
                      <div
                        key={d}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '6px 8px',
                          background: '#FFFBF7',
                          borderRadius: 10,
                          fontSize: '0.78rem',
                        }}
                      >
                        <strong style={{ textTransform: 'uppercase', color: '#EA460B' }}>{d}</strong>
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Avaliações */}
                <div
                  style={{
                    background: '#FFFFFF',
                    padding: 18,
                    borderRadius: 22,
                    border: '1px solid #F2E6DC',
                  }}
                >
                  <h2 style={{ margin: '0 0 10px', fontSize: '1.1rem', fontWeight: 900 }}>
                    ⭐ Avaliações ({selectedEst.review_count})
                  </h2>
                  {user ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!reviewComment.trim()) return;
                        await supabase.from('reviews').upsert({
                          establishment_id: selectedEst.id,
                          user_id: user.id,
                          author_name: user.email?.split('@')[0] || 'Cliente',
                          rating: reviewRating,
                          comment: reviewComment.trim(),
                        });
                        setReviewComment('');
                        openEstablishment(selectedEst);
                      }}
                      style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}
                    >
                      <RatingStars value={reviewRating} interactive onChange={setReviewRating} />
                      <textarea
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Escreva sua avaliação..."
                        rows={2}
                        style={{ padding: 10, borderRadius: 12, border: '1px solid #EAD8CA' }}
                      />
                      <button
                        type="submit"
                        style={{
                          minHeight: 40,
                          borderRadius: 12,
                          border: 'none',
                          background: '#FF5A1F',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Enviar avaliação
                      </button>
                    </form>
                  ) : null}
                  {(selectedEst.reviews || []).map((r) => (
                    <div key={r.id} style={{ padding: '8px 0', borderTop: '1px solid #F7EFE9' }}>
                      <strong>{r.author_name}</strong> • {'★'.repeat(r.rating)}
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#57534E' }}>{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <WhatsAppFloatingButton
              whatsappNumber={selectedEst.whatsapp_number}
              establishmentName={selectedEst.name}
              customMessage={selectedEst.whatsapp_message}
              onTrackClick={() => trackSiteWhatsAppClick(selectedEst.id)}
            />
            <PhotoLightbox
              photos={
                selectedEst.photos && selectedEst.photos.length > 0
                  ? selectedEst.photos
                  : [{ id: 'cover', image_url: selectedEst.cover_image_url, caption: selectedEst.name }]
              }
              activeIndex={lightboxIdx}
              onClose={() => setLightboxIdx(null)}
              onChangeIndex={setLightboxIdx}
            />
          </div>
        ) : loadingFeed ? (
          <RangoSkeleton />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {/* Search & Hero */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar restaurantes, botecos, depósitos de bebidas ou bairros..."
                style={{
                  flex: '1 1 260px',
                  minHeight: 48,
                  padding: '0 16px',
                  borderRadius: 16,
                  border: '1px solid #EAD8CA',
                  background: '#FFFFFF',
                  fontSize: '0.94rem',
                }}
              />
            </div>

            <AnimatedBannerCarousel
              banners={feed.banners}
              onAction={(b) => {
                if (b.target_type === 'ai') setAiModal(true);
                else if (b.target_type === 'category') setSelectedCategory(b.target_value);
              }}
            />

            {/* Categorias */}
            <section>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 900 }}>
                Explore por Categoria
              </h2>
              <div
                className="rango-hide-scroll"
                style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 6 }}
              >
                {feed.categories.map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    selected={selectedCategory === cat.slug}
                    onSelect={setSelectedCategory}
                  />
                ))}
              </div>
            </section>

            {/* Recomendações do Dia + Produtos */}
            <section>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.25rem', fontWeight: 900 }}>
                🔥 Recomendações do Dia & Produtos
              </h2>
              <div
                className="rango-hide-scroll"
                style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 6 }}
              >
                {feed.recommendedProducts.map((item) => (
                  <ProductRecommendationCard
                    key={item.id}
                    item={item}
                    onSelect={openFromProduct}
                  />
                ))}
              </div>
            </section>

            {/* Non-invasive Ad Banner */}
            <AdBannerSlot ad={feed.ads[0]} />

            {/* Establishments Grid */}
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900 }}>
                  🏪 Estabelecimentos Locais ({filtered.length})
                </h2>
                {selectedCategory ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('')}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#E11D48',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Mostrar todos
                  </button>
                ) : null}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
                  gap: 16,
                }}
              >
                {filtered.map((est) => (
                  <EstablishmentCard
                    key={est.id}
                    establishment={est}
                    isFavorite={favoriteIds.includes(est.id)}
                    onToggleFavorite={toggleFavorite}
                    onOpen={openEstablishment}
                  />
                ))}
              </div>
            </section>

            {/* Interactive Map Section */}
            <section id="mapa-rango">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900 }}>
                  🗺️ Navegue no Mapa Perto de Você
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    navigator.geolocation?.getCurrentPosition((pos) => {
                      setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                    });
                  }}
                  style={{
                    minHeight: 38,
                    padding: '0 14px',
                    borderRadius: 999,
                    border: 'none',
                    background: '#FF5A1F',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Usar minha localização 🎯
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: 16,
                  alignItems: 'stretch',
                }}
              >
                <div
                  ref={mapContainerRef}
                  style={{ width: '100%', minHeight: 320, borderRadius: 22, overflow: 'hidden', border: '1px solid #F2E6DC' }}
                />
                {mapPinEst ? (
                  <div
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 22,
                      padding: 16,
                      border: '1px solid #F2E6DC',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#FF5A1F' }}>
                        ATALHO DO MAPA • {calculateDistanceKm(userCoords.lat, userCoords.lng, mapPinEst.latitude, mapPinEst.longitude)} km
                      </span>
                      <img
                        src={mapPinEst.cover_image_url}
                        alt={mapPinEst.name}
                        style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 14, marginTop: 8 }}
                      />
                      <h3 style={{ margin: '10px 0 4px', fontSize: '1.15rem', fontWeight: 900 }}>
                        {mapPinEst.name}
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: '#78716C' }}>
                        {mapPinEst.address_line} — {mapPinEst.neighborhood}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => openEstablishment(mapPinEst)}
                        style={{
                          flex: 1,
                          minHeight: 42,
                          borderRadius: 12,
                          border: 'none',
                          background: '#FFF0E8',
                          color: '#EA460B',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Abrir Perfil Completo
                      </button>
                      <a
                        href={buildWhatsAppLink(mapPinEst.whatsapp_number, mapPinEst.name, mapPinEst.whatsapp_message)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          minHeight: 42,
                          padding: '0 14px',
                          borderRadius: 12,
                          background: '#25D366',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>

            {/* Eventos & Chat Local */}
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 20,
              }}
            >
              <div>
                <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 900 }}>
                  🎉 Eventos Locais
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {feed.events.map((ev) => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      onOpenEstablishment={(slug) => {
                        const found = feed.allEstablishments.find((e) => e.slug === slug);
                        if (found) openEstablishment(found);
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <h2 style={{ margin: '0 0 12px', fontSize: '1.2rem', fontWeight: 900 }}>
                  💬 Chat da Galera do Bairro
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {communityMsgs.slice(0, 4).map((m) => (
                    <div
                      key={m.id}
                      style={{
                        background: '#FFFFFF',
                        padding: 12,
                        borderRadius: 16,
                        border: '1px solid #F2E6DC',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem' }}>
                        <strong style={{ color: '#FF5A1F' }}>{m.author_name}</strong>
                        <span style={{ color: '#78716C' }}>{m.neighborhood}</span>
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem' }}>{m.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Partner Ads Tab/Section */}
            <AdBannerSlot ad={feed.ads[1] || feed.ads[0]} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          background: '#1C1917',
          color: '#E7E5E4',
          padding: '28px 16px',
          marginTop: 20,
        }}
      >
        <div
          style={{
            maxWidth: 1180,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div>
            <strong style={{ fontSize: '1.1rem', color: '#FF5A1F' }}>Rango</strong>
            <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#A8A29E' }}>
              Conectando você aos melhores botecos, depósitos e restaurantes locais direto no WhatsApp.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: '0.82rem' }}>
            <a href="/bko" style={{ color: '#FDBA74', textDecoration: 'none', fontWeight: 700 }}>
              Acesso BKO Admin →
            </a>
          </div>
        </div>
      </footer>

      {/* AI Recommender Modal */}
      {aiModal ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(28,25,23,0.55)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              background: '#FFFFFF',
              borderRadius: 24,
              padding: 20,
              boxShadow: '0 24px 48px rgba(0,0,0,0.28)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 900 }}>✨ Rango IA — O que pedir hoje?</h3>
              <button
                type="button"
                onClick={() => setAiModal(false)}
                style={{ border: 'none', background: '#F5EFE9', borderRadius: 999, width: 34, height: 34, cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAskAi} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ex: boteco barato ou depósito aberto agora..."
                style={{ flex: 1, minHeight: 42, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }}
              />
              <button
                type="submit"
                disabled={aiBusy}
                style={{
                  minHeight: 42,
                  padding: '0 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#E11D48',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {aiBusy ? '...' : 'Pedir'}
              </button>
            </form>
            {aiReply ? (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 14, background: '#FFFBF7', fontSize: '0.86rem', whiteSpace: 'pre-line' }}>
                {aiReply}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {aiSlugs.map((slug) => {
                    const est = feed.allEstablishments.find((e) => e.slug === slug);
                    if (!est) return null;
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => {
                          setAiModal(false);
                          openEstablishment(est);
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: 10,
                          border: 'none',
                          background: '#FFE4E8',
                          color: '#BE123C',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Ver {est.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Simple Auth Modal */}
      {authModal ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(28,25,23,0.55)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
        >
          <div style={{ width: '100%', maxWidth: 380, background: '#FFFFFF', borderRadius: 22, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontWeight: 900 }}>Conta Rango</h3>
              <button type="button" onClick={() => setAuthModal(false)} style={{ border: 'none', background: '#F5EFE9', borderRadius: 999, width: 32, height: 32, cursor: 'pointer' }}>✕</button>
            </div>
            {user ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ margin: 0 }}>Logado como <strong>{user.email}</strong></p>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Seu nome"
                  style={{ minHeight: 40, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }}
                />
                <input
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Seu bairro"
                  style={{ minHeight: 40, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }}
                />
                {authMsg ? <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 700 }}>{authMsg}</div> : null}
                <button
                  type="button"
                  onClick={async () => {
                    await supabase
                      .from('profiles')
                      .update({
                        display_name: displayName.trim() || user.email?.split('@')[0] || 'Cliente',
                        neighborhood: neighborhood.trim() || 'Centro',
                        updated_at: new Date().toISOString(),
                      })
                      .eq('id', user.id);
                    setAuthMsg('Perfil atualizado!');
                  }}
                  style={{ width: '100%', minHeight: 42, borderRadius: 12, border: 'none', background: '#FF5A1F', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                >
                  Salvar Perfil
                </button>
                <button
                  type="button"
                  onClick={() => {
                    supabase.auth.signOut();
                    setUser(null);
                    setAuthModal(false);
                  }}
                  style={{ width: '100%', minHeight: 42, borderRadius: 12, border: '1px solid #E11D48', background: '#FFFFFF', color: '#E11D48', fontWeight: 800, cursor: 'pointer' }}
                >
                  Sair
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  onClick={async () => {
                    const { error } = await supabase.auth.signInWithOAuth({
                      provider: 'google',
                      options: { redirectTo: window.location.origin },
                    });
                    if (error) setAuthMsg(error.message);
                  }}
                  style={{ minHeight: 42, borderRadius: 12, border: '1px solid #EAD8CA', background: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                >
                  🔵 Continuar com Google
                </button>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" style={{ minHeight: 42, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }} />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha (ou use Link Mágico)" style={{ minHeight: 42, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }} />
                {authMsg ? <div style={{ fontSize: '0.78rem', color: '#E11D48' }}>{authMsg}</div> : null}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={async () => {
                      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
                      if (error) setAuthMsg(error.message);
                      else {
                        setUser(data.user);
                        setAuthModal(false);
                      }
                    }}
                    style={{ flex: 1, minHeight: 42, borderRadius: 12, border: 'none', background: '#FF5A1F', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const { data, error } = await supabase.auth.signUp({ email, password });
                      if (error) setAuthMsg(error.message);
                      else {
                        setUser(data.user);
                        setAuthMsg('Conta criada!');
                      }
                    }}
                    style={{ flex: 1, minHeight: 42, borderRadius: 12, border: '1px solid #FF5A1F', background: '#FFFFFF', color: '#FF5A1F', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Cadastrar
                  </button>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!email.trim()) {
                      setAuthMsg('Informe seu e-mail para receber o Link Mágico.');
                      return;
                    }
                    const { error } = await supabase.auth.signInWithOtp({
                      email: email.trim(),
                      options: { emailRedirectTo: window.location.origin },
                    });
                    setAuthMsg(error ? error.message : 'Link mágico enviado para seu e-mail!');
                  }}
                  style={{ minHeight: 38, borderRadius: 10, border: 'none', background: '#FFF0E8', color: '#EA460B', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  ✨ Enviar Link Mágico por E-mail
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
