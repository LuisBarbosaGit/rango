import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  buildMapsDirectionsLinks,
  buildWhatsAppLink,
  calculateDistanceKm,
  DEFAULT_COORDS,
  FALLBACK_HOME_FEED,
  formatPriceBRL,
  getChatCooldownRemainingSeconds,
  getOpeningStatus,
  sanitizeCommunityMessage,
  sortEstablishmentsByProximity,
  type CommunityMessage,
  type Establishment,
  type HomeFeedPayload,
  type MenuItem,
} from '@rango/shared';
import {
  AdBannerSlot,
  AiFloatingButton,
  AnimatedBannerCarousel,
  CategoryCard,
  EstablishmentCard,
  EventCard,
  EventsPage,
  InteractiveNearbyMap,
  PhotoLightbox,
  ProductRecommendationCard,
  RangoLogo,
  RangoSkeleton,
  RatingStars,
  ReportIssueModal,
  ShareButton,
  WhatsAppFloatingButton,
} from '@rango/ui';
import {
  askSiteAiStream,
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
  const [activePage, setActivePage] = useState<'home' | 'events'>('home');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const deepLinkHandledRef = useRef(false);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number }>(() => {
    try {
      const saved = localStorage.getItem('rango_user_coords_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { latitude: number; longitude: number };
        if (typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
          return { latitude: parsed.latitude, longitude: parsed.longitude };
        }
      }
    } catch {
      // ignore storage error
    }
    return {
      latitude: DEFAULT_COORDS.latitude,
      longitude: DEFAULT_COORDS.longitude,
    };
  });
  const [locationLabel, setLocationLabel] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('rango_user_coords_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { label?: string };
        if (parsed.label) return parsed.label;
      }
    } catch {
      // ignore storage error
    }
    return DEFAULT_COORDS.neighborhood;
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
  const [pendingFavIds, setPendingFavIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState('');

  const [aiModal, setAiModal] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiSlugs, setAiSlugs] = useState<string[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiToolsUsed, setAiToolsUsed] = useState<string[]>([]);
  const [aiMetaBadge, setAiMetaBadge] = useState('');
  const [communityMsgs, setCommunityMsgs] = useState<CommunityMessage[]>([]);
  const [siteChatInput, setSiteChatInput] = useState('');
  const [siteChatNeighborhood, setSiteChatNeighborhood] = useState('all');
  const [siteChatFeedback, setSiteChatFeedback] = useState('');
  const [siteLastChatSentAt, setSiteLastChatSentAt] = useState<number | null>(null);
  const [siteCooldownRemaining, setSiteCooldownRemaining] = useState(0);
  const [siteRealtimeLive, setSiteRealtimeLive] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');

  const detailMapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchSiteHome()
      .then((data) => {
        setFeed(data);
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

    const chatChannel = supabase
      .channel('rango-community-chat-site')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_messages' },
        (payload: any) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            const nextMsg = payload.new as CommunityMessage;
            if (nextMsg.is_hidden) return;
            setCommunityMsgs((prev) =>
              prev.some((m) => m.id === nextMsg.id)
                ? prev
                : [nextMsg, ...prev].slice(0, 60),
            );
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const updated = payload.new as CommunityMessage;
            setCommunityMsgs((prev) =>
              updated.is_hidden
                ? prev.filter((m) => m.id !== updated.id)
                : prev.map((m) => (m.id === updated.id ? updated : m)),
            );
          } else if (payload.eventType === 'DELETE' && payload.old?.id) {
            setCommunityMsgs((prev) => prev.filter((m) => m.id !== payload.old.id));
          }
        },
      )
      .subscribe((status: string) => {
        setSiteRealtimeLive(status === 'SUBSCRIBED');
      });

    return () => {
      sub.subscription.unsubscribe();
      supabase.removeChannel(chatChannel);
    };
  }, []);

  useEffect(() => {
    if (!siteLastChatSentAt) {
      setSiteCooldownRemaining(0);
      return;
    }
    const tick = () => {
      const rem = getChatCooldownRemainingSeconds(siteLastChatSentAt, Date.now(), 15);
      setSiteCooldownRemaining(rem);
      if (rem === 0) setSiteLastChatSentAt(null);
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [siteLastChatSentAt]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  };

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

  const updateUserLocation = (
    coords: { latitude: number; longitude: number },
    label: string,
  ) => {
    setUserCoords(coords);
    setLocationLabel(label);
    setNeighborhood(label);
    try {
      localStorage.setItem(
        'rango_user_coords_v1',
        JSON.stringify({ ...coords, label }),
      );
    } catch {
      // ignore storage error
    }
  };

  const syncSlugToUrl = (slug: string | null) => {
    try {
      const nextUrl = slug
        ? `${window.location.pathname}?local=${encodeURIComponent(slug)}`
        : window.location.pathname;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // ignore history errors
    }
  };

  const openEstablishment = async (est: Establishment) => {
    setSelectedEst(est);
    syncSlugToUrl(est.slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const full = await fetchSiteEstablishmentDetail(est.slug, est);
    setSelectedEst(full);
  };

  const closeEstablishment = () => {
    setSelectedEst(null);
    syncSlugToUrl(null);
  };

  useEffect(() => {
    if (deepLinkHandledRef.current || loadingFeed) return;
    const params = new URLSearchParams(window.location.search);
    const slugParam = params.get('local');
    if (slugParam) {
      deepLinkHandledRef.current = true;
      const found = feed.allEstablishments.find((e) => e.slug === slugParam);
      if (found) {
        void openEstablishment(found);
      } else {
        fetchSiteEstablishmentDetail(slugParam).then((fetched) => {
          if (fetched) {
            setSelectedEst(fetched);
            syncSlugToUrl(fetched.slug);
          }
        });
      }
    }
  }, [loadingFeed, feed.allEstablishments]);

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
    if (pendingFavIds.includes(id)) return;

    const prevFavorites = favoriteIds;
    const has = prevFavorites.includes(id);
    const nextFavorites = has
      ? prevFavorites.filter((x) => x !== id)
      : [...prevFavorites, id];

    setPendingFavIds((p) => [...p, id]);
    setFavoriteIds(nextFavorites);

    try {
      const { error } = has
        ? await supabase.from('favorites').delete().eq('user_id', user.id).eq('establishment_id', id)
        : await supabase.from('favorites').insert({ user_id: user.id, establishment_id: id });

      if (error) {
        setFavoriteIds(prevFavorites);
        showToast('Não foi possível atualizar seu favorito agora.');
      } else {
        showToast(has ? 'Removido dos favoritos.' : '❤️ Salvo nos seus favoritos!');
      }
    } catch {
      setFavoriteIds(prevFavorites);
      showToast('Sem conexão ao salvar favorito.');
    } finally {
      setPendingFavIds((p) => p.filter((x) => x !== id));
    }
  };

  const handleSiteSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiteChatFeedback('');
    if (!user) {
      setAuthModal(true);
      return;
    }
    const rem = getChatCooldownRemainingSeconds(siteLastChatSentAt, Date.now(), 15);
    if (rem > 0) {
      setSiteCooldownRemaining(rem);
      setSiteChatFeedback(`Aguarde ${rem}s antes de enviar outra dica.`);
      return;
    }

    const moderated = sanitizeCommunityMessage(siteChatInput);
    if (moderated.blocked) {
      setSiteChatFeedback(moderated.reason || 'Mensagem bloqueada.');
      return;
    }

    const targetNeighborhood =
      siteChatNeighborhood !== 'all'
        ? siteChatNeighborhood
        : neighborhood || locationLabel || 'Centro';

    const { data, error } = await supabase
      .from('community_messages')
      .insert({
        user_id: user.id,
        author_name: displayName || user.email?.split('@')[0] || 'Vizinho',
        neighborhood: targetNeighborhood,
        message: moderated.cleanText,
      })
      .select()
      .single();

    if (error) {
      setSiteChatFeedback(error.message);
      return;
    }

    if (data) {
      const created = data as CommunityMessage;
      setCommunityMsgs((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [created, ...prev],
      );
      setSiteChatInput('');
      setSiteLastChatSentAt(Date.now());
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiBusy) return;
    setAiBusy(true);
    setAiReply('');
    setAiSlugs([]);
    setAiToolsUsed([]);
    setAiMetaBadge('');
    try {
      await askSiteAiStream(
        {
          message: aiInput,
          neighborhood,
          lat: userCoords.latitude,
          lng: userCoords.longitude,
          userKey: user?.id || 'guest-site',
        },
        feed.allEstablishments,
        {
          onToken: (delta) => setAiReply((prev) => prev + delta),
          onDone: (meta) => {
            setAiReply((prev) => prev || meta.reply);
            setAiSlugs(meta.recommendedSlugs);
            setAiToolsUsed(meta.toolsCalled || []);
            setAiMetaBadge(
              `${meta.provider}/${meta.model}${meta.usedFallback ? ' (fallback)' : ''}`,
            );
          },
        },
      );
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
    const matched = base.filter((e) => {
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
    return sortEstablishmentsByProximity(matched, userCoords).map((e) => ({
      ...e,
      distance_km: Number(
        calculateDistanceKm(
          userCoords.latitude,
          userCoords.longitude,
          e.latitude,
          e.longitude,
        ).toFixed(1),
      ),
    }));
  }, [feed.allEstablishments, searchResults, selectedCategory, search, userCoords]);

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
            onClick={() => {
              closeEstablishment();
              setActivePage('home');
            }}
            style={{ cursor: 'pointer' }}
          >
            <RangoLogo subtitle="Hub Local • WhatsApp Direto" />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => {
                closeEstablishment();
                setActivePage('events');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              style={{
                minHeight: 38,
                padding: '0 12px',
                borderRadius: 999,
                border: activePage === 'events' && !selectedEst ? 'none' : '1px solid #EAD8CA',
                background:
                  activePage === 'events' && !selectedEst
                    ? 'linear-gradient(135deg, #FF5A1F, #E11D48)'
                    : '#FFFFFF',
                color: activePage === 'events' && !selectedEst ? '#FFFFFF' : '#1C1917',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              🎉 Eventos
            </button>
            <a
              href="#mapa-rango"
              onClick={() => {
                closeEstablishment();
                setActivePage('home');
              }}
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
        {toastMsg ? (
          <div
            role="status"
            style={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 1350,
              background: '#1C1917',
              color: '#FFFFFF',
              padding: '10px 16px',
              borderRadius: 999,
              fontSize: '0.82rem',
              fontWeight: 700,
              boxShadow: '0 10px 24px rgba(0,0,0,0.24)',
            }}
          >
            {toastMsg}
          </div>
        ) : null}
        {selectedEst ? (
          <div>
            <button
              type="button"
              onClick={closeEstablishment}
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShareButton establishment={selectedEst} compact />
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
                  <ReportIssueModal
                    establishmentName={selectedEst.name}
                    onSubmit={async ({ reportType, details }) => {
                      const { error } = await supabase.from('establishment_reports').insert({
                        establishment_id: selectedEst.id,
                        user_id: user?.id ?? null,
                        reporter_name: displayName || user?.email?.split('@')[0] || 'Visitante Site',
                        report_type: reportType,
                        details,
                      });
                      if (error) throw new Error(error.message);
                    }}
                  />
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
                        const clean = reviewComment.trim();
                        if (clean.length < 2) {
                          setReviewFeedback('Escreva pelo menos 2 caracteres na avaliação.');
                          return;
                        }
                        setReviewFeedback('');
                        const { error } = await supabase.from('reviews').upsert(
                          {
                            establishment_id: selectedEst.id,
                            user_id: user.id,
                            author_name: displayName || user.email?.split('@')[0] || 'Cliente',
                            rating: reviewRating,
                            comment: clean,
                          },
                          { onConflict: 'establishment_id,user_id' },
                        );
                        if (error) {
                          setReviewFeedback(error.message);
                          return;
                        }
                        setReviewComment('');
                        setReviewFeedback('✅ Avaliação publicada! Nota média atualizada.');
                        const refreshed = await fetchSiteEstablishmentDetail(selectedEst.slug, selectedEst);
                        setSelectedEst(refreshed);
                        setFeed((prev) => ({
                          ...prev,
                          allEstablishments: prev.allEstablishments.map((item) =>
                            item.id === refreshed.id
                              ? { ...item, avg_rating: refreshed.avg_rating, review_count: refreshed.review_count }
                              : item,
                          ),
                        }));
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
                      {reviewFeedback ? (
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: reviewFeedback.startsWith('✅') ? '#047857' : '#B91C1C' }}>
                          {reviewFeedback}
                        </div>
                      ) : null}
                    </form>
                  ) : null}
                  {(selectedEst.reviews || []).map((r) => (
                    <div key={r.id} style={{ padding: '8px 0', borderTop: '1px solid #F7EFE9' }}>
                      <strong>{r.author_name}</strong> • {'★'.repeat(r.rating)}
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#57534E' }}>{r.comment}</p>
                      {r.admin_reply ? (
                        <div
                          style={{
                            marginTop: 6,
                            padding: '6px 10px',
                            borderRadius: 10,
                            background: '#FFF0E8',
                            borderLeft: '3px solid #FF5A1F',
                            fontSize: '0.78rem',
                            color: '#7C2D12',
                          }}
                        >
                          <strong>💬 {r.admin_reply_author || 'Equipe Rango'}:</strong>{' '}
                          {r.admin_reply}
                        </div>
                      ) : null}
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
        ) : activePage === 'events' ? (
          <EventsPage
            events={feed.events}
            ad={feed.ads[1] || feed.ads[0]}
            onBack={() => setActivePage('home')}
            onOpenEstablishment={(slug) => {
              const found = feed.allEstablishments.find((e) => e.slug === slug);
              if (found) openEstablishment(found);
            }}
          />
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
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#9A3412' }}>
                  📌 {locationLabel}
                </span>
              </div>

              <InteractiveNearbyMap
                establishments={feed.allEstablishments}
                categories={feed.categories}
                userCoords={userCoords}
                locationLabel={locationLabel}
                onChangeUserLocation={updateUserLocation}
                onSelectEstablishment={openEstablishment}
                onOpenWhatsApp={(est) => trackSiteWhatsAppClick(est.id)}
                height={470}
              />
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900 }}>
                    🎉 Eventos Locais
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePage('events');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#E11D48',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                    }}
                  >
                    Ver todos →
                  </button>
                </div>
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900 }}>
                    💬 Chat da Galera do Bairro
                  </h2>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '4px 8px',
                      borderRadius: 999,
                      background: siteRealtimeLive ? '#DCFCE7' : '#F3F4F6',
                      color: siteRealtimeLive ? '#166534' : '#6B7280',
                    }}
                  >
                    {siteRealtimeLive ? '● Ao vivo' : 'Conectando'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                  {['all', neighborhood || 'Centro', 'Pinheiros', 'Vila Mariana', 'Mooca'].map((opt) => {
                    const active = siteChatNeighborhood === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSiteChatNeighborhood(opt)}
                        style={{
                          minHeight: 30,
                          padding: '0 10px',
                          borderRadius: 999,
                          border: active ? 'none' : '1px solid #F2E6DC',
                          background: active ? '#FF5A1F' : '#FFFFFF',
                          color: active ? '#FFFFFF' : '#57534E',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {opt === 'all' ? 'Todos' : opt}
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSiteSendChat} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <input
                    value={siteChatInput}
                    onChange={(e) => setSiteChatInput(e.target.value)}
                    placeholder="Compartilhe uma dica no bairro..."
                    style={{
                      flex: 1,
                      minHeight: 40,
                      padding: '0 12px',
                      borderRadius: 12,
                      border: '1px solid #EAD8CA',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={siteCooldownRemaining > 0}
                    style={{
                      minHeight: 40,
                      padding: '0 14px',
                      borderRadius: 12,
                      border: 'none',
                      background: siteCooldownRemaining > 0 ? '#9CA3AF' : '#FF5A1F',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      cursor: siteCooldownRemaining > 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {siteCooldownRemaining > 0 ? `${siteCooldownRemaining}s` : 'Postar'}
                  </button>
                </form>

                {siteChatFeedback ? (
                  <div
                    role="alert"
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: '#B91C1C',
                      background: '#FEF2F2',
                      padding: '6px 10px',
                      borderRadius: 10,
                      marginBottom: 8,
                    }}
                  >
                    {siteChatFeedback}
                  </div>
                ) : null}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {communityMsgs
                    .filter((m) => !m.is_hidden)
                    .filter(
                      (m) =>
                        siteChatNeighborhood === 'all' ||
                        m.neighborhood.toLowerCase().includes(siteChatNeighborhood.toLowerCase()),
                    )
                    .slice(0, 5)
                    .map((m) => (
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

      {!aiModal ? (
        <AiFloatingButton onClick={() => setAiModal(true)} />
      ) : null}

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
            {aiReply || aiBusy ? (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 14, background: '#FFFBF7', fontSize: '0.86rem', whiteSpace: 'pre-line' }}>
                {aiReply}
                {aiBusy ? ' ▍' : ''}
                {!aiBusy && (aiToolsUsed.length > 0 || aiMetaBadge) ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {aiToolsUsed.map((t) => (
                      <span
                        key={t}
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: '#F3EAE3',
                          color: '#78716C',
                        }}
                      >
                        🔧 {t}
                      </span>
                    ))}
                    {aiMetaBadge ? (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: '#FFF0E8',
                          color: '#C2410C',
                        }}
                      >
                        ⚡ {aiMetaBadge}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                {aiSlugs.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                    {aiSlugs.map((slug) => {
                      const est = feed.allEstablishments.find((e) => e.slug === slug);
                      if (!est) return null;
                      return (
                        <div
                          key={slug}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: 8,
                            borderRadius: 12,
                            background: '#FFFFFF',
                            border: '1px solid #F2E6DC',
                          }}
                        >
                          <img
                            src={est.cover_image_url}
                            alt={est.name}
                            style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 800, fontSize: '0.82rem' }}>{est.name}</div>
                            <div style={{ fontSize: '0.72rem', color: '#78716C' }}>{est.neighborhood}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAiModal(false);
                              openEstablishment(est);
                            }}
                            style={{
                              minHeight: 34,
                              padding: '0 10px',
                              borderRadius: 10,
                              border: 'none',
                              background: '#FFE4E8',
                              color: '#BE123C',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Ver perfil
                          </button>
                          <a
                            href={buildWhatsAppLink(est.whatsapp_number, est.name, est.whatsapp_message)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackSiteWhatsAppClick(est.id)}
                            style={{
                              minHeight: 34,
                              padding: '0 10px',
                              borderRadius: 10,
                              background: '#22C55E',
                              color: '#FFFFFF',
                              fontWeight: 800,
                              fontSize: '0.74rem',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            WhatsApp
                          </a>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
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
