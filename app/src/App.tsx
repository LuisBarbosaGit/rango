import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildWhatsAppLink,
  calculateDistanceKm,
  DEFAULT_COORDS,
  FALLBACK_HOME_FEED,
  getChatCooldownRemainingSeconds,
  getOpeningStatus,
  sanitizeCommunityMessage,
  selectDailyHighlights,
  sortEstablishmentsByProximity,
  TASTE_TAG_OPTIONS,
  type Banner,
  type CommunityMessage,
  type Establishment,
  type HomeFeedPayload,
  type MenuItem,
  type ReportType,
} from '@rango/shared';
import {
  AdBannerSlot,
  AnimatedBannerCarousel,
  CategoryCard,
  EstablishmentCard,
  EventCard,
  InteractiveNearbyMap,
  ProductRecommendationCard,
  RangoLogo,
  RangoSkeleton,
} from '@rango/ui';
import { EstablishmentDetail } from './components/EstablishmentDetail';
import { TasteOnboardingSheet } from './components/TasteOnboardingSheet';
import {
  askRangoAiStream,
  fetchCommunityMessages,
  fetchEstablishmentDetail,
  fetchHomeFeed,
  searchEstablishments,
  supabase,
  trackWhatsAppClick,
} from './services/rangoClient';

type AppTab = 'home' | 'map' | 'ai' | 'ads' | 'account';

export const App: React.FC = () => {
  const [tab, setTab] = useState<AppTab>('home');
  const [feed, setFeed] = useState<HomeFeedPayload>(FALLBACK_HOME_FEED);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Establishment[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeEstablishment, setActiveEstablishment] = useState<Establishment | null>(null);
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

  // Auth & Profile state
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [neighborhood, setNeighborhood] = useState<string>(() => {
    try {
      return localStorage.getItem('rango_neighborhood') || 'Centro';
    } catch {
      return 'Centro';
    }
  });
  const [tasteTags, setTasteTags] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('rango_taste_tags');
      return saved ? (JSON.parse(saved) as string[]) : ['Boteco Raiz', 'Preço Camarada'];
    } catch {
      return ['Boteco Raiz', 'Preço Camarada'];
    }
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('rango_onboarding_v1');
    } catch {
      return false;
    }
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [pendingFavIds, setPendingFavIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState('');

  // AI & Local Chat state
  const [aiTabMode, setAiTabMode] = useState<'ia' | 'chat'>('ia');
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<
    Array<{
      role: 'user' | 'assistant';
      text: string;
      slugs?: string[];
      streaming?: boolean;
      toolsCalled?: string[];
      providerLabel?: string;
    }>
  >([
    {
      role: 'assistant',
      text: 'E aí! Sou a Rango IA 🔥 Me diz o que você quer comer ou beber hoje (ou quanto quer gastar) que eu acho os melhores locais do bairro.',
    },
  ]);
  const [communityMsgs, setCommunityMsgs] = useState<CommunityMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatNeighborhoodFilter, setChatNeighborhoodFilter] = useState<string>('all');
  const [chatFeedback, setChatFeedback] = useState('');
  const [lastChatSentAt, setLastChatSentAt] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [realtimeLive, setRealtimeLive] = useState(false);

  useEffect(() => {
    fetchHomeFeed()
      .then(setFeed)
      .finally(() => setLoadingFeed(false));
    fetchCommunityMessages().then(setCommunityMsgs);

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      if (data.session?.user) {
        loadFavorites(data.session.user.id);
        loadProfile(data.session.user);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        loadFavorites(session.user.id);
        loadProfile(session.user);
      } else {
        setFavoriteIds([]);
      }
    });

    const chatChannel = supabase
      .channel('rango-community-chat-app')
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
        setRealtimeLive(status === 'SUBSCRIBED');
      });

    return () => {
      sub.subscription.unsubscribe();
      supabase.removeChannel(chatChannel);
    };
  }, []);

  useEffect(() => {
    if (!lastChatSentAt) {
      setCooldownRemaining(0);
      return;
    }
    const tick = () => {
      const rem = getChatCooldownRemainingSeconds(lastChatSentAt, Date.now(), 15);
      setCooldownRemaining(rem);
      if (rem === 0) setLastChatSentAt(null);
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [lastChatSentAt]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  };

  const loadFavorites = async (userId: string) => {
    const { data } = await supabase
      .from('favorites')
      .select('establishment_id')
      .eq('user_id', userId);
    if (data) setFavoriteIds(data.map((r: any) => r.establishment_id));
  };

  const loadProfile = async (authUser: any) => {
    const fallbackName =
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      authUser.email?.split('@')[0] ||
      '';
    const { data } = await supabase
      .from('profiles')
      .select('display_name, neighborhood, taste_tags')
      .eq('id', authUser.id)
      .maybeSingle();

    if (data) {
      setDisplayName(data.display_name || fallbackName);
      if (data.neighborhood) setNeighborhood(data.neighborhood);
      if (Array.isArray(data.taste_tags) && data.taste_tags.length > 0) {
        setTasteTags(data.taste_tags);
      }
    } else {
      setDisplayName(fallbackName);
    }
  };

  const persistPreferences = async (
    nextNeighborhood: string,
    nextTags: string[],
    nextName?: string,
  ) => {
    setNeighborhood(nextNeighborhood);
    setTasteTags(nextTags);
    if (nextName !== undefined) setDisplayName(nextName);
    try {
      localStorage.setItem('rango_onboarding_v1', '1');
      localStorage.setItem('rango_neighborhood', nextNeighborhood);
      localStorage.setItem('rango_taste_tags', JSON.stringify(nextTags));
    } catch {
      // ignore storage failure
    }
    if (user) {
      await supabase
        .from('profiles')
        .update({
          display_name: (nextName ?? displayName) || user.email?.split('@')[0] || 'Cliente',
          neighborhood: nextNeighborhood,
          taste_tags: nextTags,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
    }
  };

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
      localStorage.setItem('rango_neighborhood', label);
    } catch {
      // ignore storage failure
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
    setActiveEstablishment(est);
    syncSlugToUrl(est.slug);
    const full = await fetchEstablishmentDetail(est.slug, est);
    setActiveEstablishment(full);
  };

  const closeEstablishment = () => {
    setActiveEstablishment(null);
    syncSlugToUrl(null);
  };

  const openBySlug = async (slug: string) => {
    const found = feed.allEstablishments.find((e) => e.slug === slug);
    if (found) {
      await openEstablishment(found);
      return;
    }
    const fetched = await fetchEstablishmentDetail(slug);
    if (fetched) {
      setActiveEstablishment(fetched);
      syncSlugToUrl(fetched.slug);
    }
  };

  useEffect(() => {
    if (deepLinkHandledRef.current || loadingFeed) return;
    const params = new URLSearchParams(window.location.search);
    const slugParam = params.get('local');
    if (slugParam) {
      deepLinkHandledRef.current = true;
      void openBySlug(slugParam);
    }
  }, [loadingFeed, feed.allEstablishments]);

  const openFromProduct = async (item: MenuItem) => {
    const found = feed.allEstablishments.find(
      (e) => e.id === item.establishment_id || e.slug === item.establishment_slug,
    );
    if (found) await openEstablishment(found);
  };

  const handleToggleFavorite = async (establishmentId: string) => {
    if (!user) {
      setTab('account');
      closeEstablishment();
      setAuthMsg('Entre com seu e-mail para salvar restaurantes favoritos.');
      return;
    }
    if (pendingFavIds.includes(establishmentId)) return;

    const prevFavorites = favoriteIds;
    const exists = prevFavorites.includes(establishmentId);
    const nextFavorites = exists
      ? prevFavorites.filter((id) => id !== establishmentId)
      : [...prevFavorites, establishmentId];

    // Optimistic UI update + in-flight guard + rollback on failure
    setPendingFavIds((p) => [...p, establishmentId]);
    setFavoriteIds(nextFavorites);

    try {
      const { error } = exists
        ? await supabase
            .from('favorites')
            .delete()
            .eq('user_id', user.id)
            .eq('establishment_id', establishmentId)
        : await supabase.from('favorites').insert({
            user_id: user.id,
            establishment_id: establishmentId,
          });

      if (error) {
        setFavoriteIds(prevFavorites);
        showToast('Não foi possível atualizar seu favorito agora.');
      } else {
        showToast(exists ? 'Removido dos favoritos.' : '❤️ Salvo nos seus favoritos!');
      }
    } catch {
      setFavoriteIds(prevFavorites);
      showToast('Sem conexão ao salvar favorito.');
    } finally {
      setPendingFavIds((p) => p.filter((id) => id !== establishmentId));
    }
  };

  const handleBannerAction = (banner: Banner) => {
    if (banner.target_type === 'ai') {
      setTab('ai');
      setAiTabMode('ia');
    } else if (banner.target_type === 'category') {
      setSelectedCategory(banner.target_value);
    } else if (banner.target_type === 'establishment') {
      openBySlug(banner.target_value);
    }
  };

  useEffect(() => {
    const clean = search.trim();
    if (clean.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = window.setTimeout(() => {
      searchEstablishments(clean).then((rows) => {
        if (rows) setSearchResults(rows);
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const filteredEstablishments = useMemo(() => {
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

  const sortedDailyPicks = useMemo(() => {
    const base =
      feed.dailyPicks.length > 0 ? feed.dailyPicks : feed.allEstablishments;
    const picked = selectDailyHighlights(base, new Date(), 6);
    return sortEstablishmentsByProximity(picked, userCoords).map((e) => ({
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
  }, [feed.dailyPicks, feed.allEstablishments, userCoords]);

  const sendAiPrompt = async (promptText?: string) => {
    const text = (promptText ?? aiInput).trim();
    if (!text || aiLoading) return;
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text },
      { role: 'assistant', text: '', streaming: true },
    ]);
    if (!promptText) setAiInput('');
    setAiLoading(true);
    try {
      await askRangoAiStream(
        {
          message: text,
          tasteTags,
          neighborhood,
          lat: userCoords.latitude,
          lng: userCoords.longitude,
          userKey: user?.id || 'guest-app',
        },
        feed.allEstablishments,
        {
          onToken: (delta) => {
            setAiMessages((prev) => {
              const next = [...prev];
              const lastIdx = next.length - 1;
              if (next[lastIdx]?.role === 'assistant') {
                next[lastIdx] = {
                  ...next[lastIdx],
                  text: next[lastIdx].text + delta,
                };
              }
              return next;
            });
          },
          onDone: (meta) => {
            setAiMessages((prev) => {
              const next = [...prev];
              const lastIdx = next.length - 1;
              if (next[lastIdx]?.role === 'assistant') {
                next[lastIdx] = {
                  ...next[lastIdx],
                  text: next[lastIdx].text || meta.reply,
                  slugs: meta.recommendedSlugs,
                  streaming: false,
                  toolsCalled: meta.toolsCalled,
                  providerLabel: `${meta.provider}/${meta.model}${meta.usedFallback ? ' (fallback)' : ''}`,
                };
              }
              return next;
            });
          },
        },
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAuth = async (mode: 'login' | 'signup' | 'magic') => {
    setAuthMsg('');
    if (mode === 'magic') {
      if (!email.trim()) {
        setAuthMsg('Informe seu e-mail para receber o link mágico.');
        return;
      }
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      setAuthMsg(
        error
          ? error.message
          : 'Link mágico enviado! Verifique sua caixa de entrada.',
      );
      return;
    }

    if (!email || !password) {
      setAuthMsg('Informe e-mail e senha (mínimo 6 caracteres).');
      return;
    }
    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName || email.split('@')[0] } },
          });

    if (error) setAuthMsg(error.message);
    else setAuthMsg(mode === 'signup' ? 'Conta criada! Já pode favoritar e avaliar.' : 'Bem-vindo ao Rango!');
  };

  const handleGoogleOAuth = async () => {
    setAuthMsg('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) setAuthMsg(error.message);
  };

  const handleSendLocalChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setChatFeedback('');
    if (!user) {
      setAuthMsg('Entre na aba Conta para mandar mensagem no chat local.');
      setTab('account');
      return;
    }
    const remaining = getChatCooldownRemainingSeconds(lastChatSentAt, Date.now(), 15);
    if (remaining > 0) {
      setCooldownRemaining(remaining);
      setChatFeedback(`Aguarde ${remaining}s para enviar outra dica.`);
      return;
    }

    const moderated = sanitizeCommunityMessage(chatInput);
    if (moderated.blocked) {
      setChatFeedback(moderated.reason || 'Mensagem não permitida.');
      return;
    }

    const activeNeighborhood =
      chatNeighborhoodFilter !== 'all'
        ? chatNeighborhoodFilter
        : neighborhood || locationLabel || 'Centro';

    const { data, error } = await supabase
      .from('community_messages')
      .insert({
        user_id: user.id,
        author_name: displayName || user.email?.split('@')[0] || 'Vizinho',
        neighborhood: activeNeighborhood,
        message: moderated.cleanText,
      })
      .select()
      .single();

    if (error) {
      setChatFeedback(error.message);
      return;
    }

    if (data) {
      const created = data as CommunityMessage;
      setCommunityMsgs((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [created, ...prev],
      );
      setChatInput('');
      setLastChatSentAt(Date.now());
    }
  };

  const chatNeighborhoodOptions = useMemo(() => {
    const unique = new Set<string>([
      neighborhood || 'Centro',
      'Pinheiros',
      'Vila Mariana',
      'Mooca',
    ]);
    for (const msg of communityMsgs) {
      if (msg.neighborhood) unique.add(msg.neighborhood);
    }
    return ['all', ...Array.from(unique)];
  }, [neighborhood, communityMsgs]);

  const visibleCommunityMsgs = useMemo(() => {
    const clean = communityMsgs.filter((m) => !m.is_hidden);
    if (chatNeighborhoodFilter === 'all') return clean;
    const target = chatNeighborhoodFilter.toLowerCase();
    return clean.filter((m) => m.neighborhood.toLowerCase().includes(target));
  }, [communityMsgs, chatNeighborhoodFilter]);

  const homeAd = feed.ads.find((a) => a.placement === 'home_strip') || feed.ads[0];

  return (
    <div
      style={{
        maxWidth: 480,
        margin: '0 auto',
        minHeight: '100dvh',
        background: '#FFFBF7',
        position: 'relative',
        paddingBottom: 88,
      }}
    >
      {/* App Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 900,
          background: 'rgba(255, 251, 247, 0.92)',
          backdropFilter: 'blur(12px)',
          padding: '12px 16px',
          borderBottom: '1px solid #F2E6DC',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <RangoLogo size="sm" subtitle={`📍 ${neighborhood}`} />
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            aria-label="Configurar bairro e gostos"
            style={{
              minHeight: 36,
              padding: '0 10px',
              borderRadius: 999,
              border: '1px solid #EAD8CA',
              background: '#FFFFFF',
              fontSize: '0.74rem',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            🎯 Gostinhos
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveEstablishment(null);
              setTab('ai');
              setAiTabMode('ia');
            }}
            style={{
              minHeight: 38,
              padding: '0 12px',
              borderRadius: 999,
              border: 'none',
              background: 'linear-gradient(135deg, #FF5A1F 0%, #E11D48 100%)',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.76rem',
              cursor: 'pointer',
              boxShadow: '0 8px 18px -8px rgba(225, 29, 72, 0.5)',
            }}
          >
            ✨ Recomendar IA
          </button>
        </div>
      </header>

      <main style={{ padding: '14px 16px' }}>
        {toastMsg ? (
          <div
            role="status"
            style={{
              position: 'fixed',
              bottom: 84,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1350,
              background: '#1C1917',
              color: '#FFFFFF',
              padding: '8px 14px',
              borderRadius: 999,
              fontSize: '0.78rem',
              fontWeight: 700,
              boxShadow: '0 10px 24px rgba(0,0,0,0.24)',
              whiteSpace: 'nowrap',
            }}
          >
            {toastMsg}
          </div>
        ) : null}

        {activeEstablishment ? (
          <EstablishmentDetail
            establishment={activeEstablishment}
            isFavorite={favoriteIds.includes(activeEstablishment.id)}
            isLoggedIn={Boolean(user)}
            onBack={closeEstablishment}
            onToggleFavorite={handleToggleFavorite}
            onTrackWhatsApp={trackWhatsAppClick}
            onReportIssue={async ({ reportType, details }) => {
              const { error } = await supabase.from('establishment_reports').insert({
                establishment_id: activeEstablishment.id,
                user_id: user?.id ?? null,
                reporter_name: displayName || user?.email?.split('@')[0] || 'Visitante App',
                report_type: reportType,
                details,
              });
              if (error) throw new Error(error.message);
            }}
            onSubmitReview={async (rating, comment) => {
              if (!user) return;
              const { error } = await supabase.from('reviews').upsert(
                {
                  establishment_id: activeEstablishment.id,
                  user_id: user.id,
                  author_name: displayName || user.email?.split('@')[0] || 'Cliente Rango',
                  rating,
                  comment,
                },
                { onConflict: 'establishment_id,user_id' },
              );
              if (error) throw new Error(error.message);
              const refreshed = await fetchEstablishmentDetail(
                activeEstablishment.slug,
                activeEstablishment,
              );
              setActiveEstablishment(refreshed);
              setFeed((prev) => ({
                ...prev,
                allEstablishments: prev.allEstablishments.map((item) =>
                  item.id === refreshed.id
                    ? { ...item, avg_rating: refreshed.avg_rating, review_count: refreshed.review_count }
                    : item,
                ),
                dailyPicks: prev.dailyPicks.map((item) =>
                  item.id === refreshed.id
                    ? { ...item, avg_rating: refreshed.avg_rating, review_count: refreshed.review_count }
                    : item,
                ),
              }));
            }}
          />
        ) : (
          <>
            {tab === 'home' && (
              loadingFeed ? (
                <RangoSkeleton />
              ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                {/* Search bar */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar boteco, depósito, marmita, bairro..."
                    style={{
                      flex: 1,
                      minHeight: 44,
                      padding: '0 14px',
                      borderRadius: 14,
                      border: '1px solid #EAD8CA',
                      background: '#FFFFFF',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>

                {/* Animated Hero Banners */}
                <AnimatedBannerCarousel
                  banners={feed.banners}
                  onAction={handleBannerAction}
                />

                {/* Decorative Categories */}
                <section>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <h2 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 900 }}>
                      Categorias do Bairro
                    </h2>
                    {selectedCategory ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#E11D48',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        Limpar filtro
                      </button>
                    ) : null}
                  </div>
                  <div
                    className="rango-hide-scroll"
                    style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}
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

                {/* Recomendações do Dia */}
                {!search && !selectedCategory ? (
                  <section>
                    <h2 style={{ margin: '0 0 10px', fontSize: '1.04rem', fontWeight: 900 }}>
                      🔥 Recomendações do Dia
                    </h2>
                    <div
                      className="rango-hide-scroll"
                      style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}
                    >
                      {sortedDailyPicks.map((est) => (
                        <div key={est.id} style={{ flex: '0 0 264px' }}>
                          <EstablishmentCard
                            establishment={est}
                            isFavorite={favoriteIds.includes(est.id)}
                            onToggleFavorite={handleToggleFavorite}
                            onOpen={openEstablishment}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                {/* Product Recommendations */}
                <section>
                  <h2 style={{ margin: '0 0 10px', fontSize: '1.04rem', fontWeight: 900 }}>
                    🍽️ Pedidas para Agora
                  </h2>
                  <div
                    className="rango-hide-scroll"
                    style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}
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

                {/* Non-invasive Google Ads Strip */}
                <AdBannerSlot ad={homeAd} compact />

                {/* All / Filtered Local Establishments */}
                <section>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                    <h2 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 900 }}>
                      🏪 Locais Pertinho de Você ({filteredEstablishments.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('map')}
                      style={{
                        border: 'none',
                        background: '#FFF0E8',
                        color: '#E11D48',
                        borderRadius: 999,
                        padding: '4px 10px',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      📌 {locationLabel}
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {filteredEstablishments.map((est) => (
                      <EstablishmentCard
                        key={est.id}
                        establishment={est}
                        isFavorite={favoriteIds.includes(est.id)}
                        onToggleFavorite={handleToggleFavorite}
                        onOpen={openEstablishment}
                      />
                    ))}
                  </div>
                </section>

                {/* Eventos Locais */}
                <section>
                  <h2 style={{ margin: '0 0 10px', fontSize: '1.04rem', fontWeight: 900 }}>
                    🎉 Eventos & Rolês do Bairro
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {feed.events.map((ev) => (
                      <EventCard
                        key={ev.id}
                        event={ev}
                        onOpenEstablishment={openBySlug}
                      />
                    ))}
                  </div>
                </section>
              </div>
              )
            )}

            {tab === 'map' && (
              <InteractiveNearbyMap
                establishments={feed.allEstablishments}
                categories={feed.categories}
                userCoords={userCoords}
                locationLabel={locationLabel}
                onChangeUserLocation={updateUserLocation}
                onSelectEstablishment={openEstablishment}
                onOpenWhatsApp={(est) => trackWhatsAppClick(est.id)}
              />
            )}

            {tab === 'ai' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    background: '#F3EAE3',
                    padding: 4,
                    borderRadius: 14,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setAiTabMode('ia')}
                    style={{
                      minHeight: 40,
                      borderRadius: 11,
                      border: 'none',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: aiTabMode === 'ia' ? '#FFFFFF' : 'transparent',
                      color: aiTabMode === 'ia' ? '#E11D48' : '#78716C',
                    }}
                  >
                    ✨ Rango IA
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiTabMode('chat')}
                    style={{
                      minHeight: 40,
                      borderRadius: 11,
                      border: 'none',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: aiTabMode === 'chat' ? '#FFFFFF' : 'transparent',
                      color: aiTabMode === 'chat' ? '#FF5A1F' : '#78716C',
                    }}
                  >
                    💬 Chat Local
                  </button>
                </div>

                {aiTabMode === 'ia' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="rango-hide-scroll" style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
                      {[
                        'Boteco barato com torresmo',
                        'Depósito de bebidas aberto',
                        'Almoço caseiro até R$35',
                        'Lanche artesanal perto',
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => sendAiPrompt(chip)}
                          style={{
                            flex: '0 0 auto',
                            padding: '8px 12px',
                            borderRadius: 999,
                            border: '1px solid #FED7AA',
                            background: '#FFF7ED',
                            color: '#EA460B',
                            fontSize: '0.76rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {aiMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          style={{
                            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                            maxWidth: '90%',
                            padding: '10px 14px',
                            borderRadius: 16,
                            background:
                              msg.role === 'user'
                                ? 'linear-gradient(135deg, #FF5A1F, #E11D48)'
                                : '#FFFFFF',
                            color: msg.role === 'user' ? '#FFFFFF' : '#1C1917',
                            border: msg.role === 'user' ? 'none' : '1px solid #F2E6DC',
                            fontSize: '0.84rem',
                            whiteSpace: 'pre-line',
                          }}
                        >
                          {msg.text}
                          {msg.streaming ? ' ▍' : ''}
                          {msg.role === 'assistant' && !msg.streaming && msg.toolsCalled?.length ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                              {msg.toolsCalled.map((toolName) => (
                                <span
                                  key={toolName}
                                  style={{
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: 999,
                                    background: '#F3EAE3',
                                    color: '#78716C',
                                  }}
                                >
                                  🔧 {toolName}
                                </span>
                              ))}
                              {msg.providerLabel ? (
                                <span
                                  style={{
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: 999,
                                    background: '#FFF0E8',
                                    color: '#C2410C',
                                  }}
                                >
                                  ⚡ {msg.providerLabel}
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                          {msg.slugs && msg.slugs.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                              {msg.slugs.map((slug) => {
                                const est = feed.allEstablishments.find((e) => e.slug === slug);
                                if (!est) return null;
                                const openInfo = getOpeningStatus(est.opening_hours);
                                return (
                                  <div
                                    key={slug}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 8,
                                      padding: 8,
                                      borderRadius: 14,
                                      background: '#FFFBF7',
                                      border: '1px solid #F2E6DC',
                                    }}
                                  >
                                    <img
                                      src={est.cover_image_url}
                                      alt={est.name}
                                      style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                                    />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 800, fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {est.name}
                                      </div>
                                      <div style={{ fontSize: '0.7rem', color: '#78716C' }}>
                                        {est.neighborhood} • {openInfo.isOpen ? '🟢 Aberto' : '🔴 Fechado'}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openEstablishment(est)}
                                      style={{
                                        minHeight: 34,
                                        padding: '0 9px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: '#FFF0E8',
                                        color: '#E11D48',
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      Ver
                                    </button>
                                    <a
                                      href={buildWhatsAppLink(est.whatsapp_number, est.name, est.whatsapp_message)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => trackWhatsAppClick(est.id)}
                                      style={{
                                        minHeight: 34,
                                        padding: '0 9px',
                                        borderRadius: 10,
                                        background: '#22C55E',
                                        color: '#FFFFFF',
                                        fontWeight: 800,
                                        fontSize: '0.72rem',
                                        textDecoration: 'none',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                      }}
                                    >
                                      Whats
                                    </a>
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendAiPrompt();
                      }}
                      style={{ display: 'flex', gap: 8, marginTop: 4 }}
                    >
                      <input
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        placeholder="Ex: quero cerveja barata e espetinho..."
                        style={{
                          flex: 1,
                          minHeight: 44,
                          padding: '0 12px',
                          borderRadius: 14,
                          border: '1px solid #EAD8CA',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={aiLoading}
                        style={{
                          minHeight: 44,
                          padding: '0 16px',
                          borderRadius: 14,
                          border: 'none',
                          background: '#E11D48',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {aiLoading ? '...' : 'Enviar'}
                      </button>
                    </form>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#78716C' }}>
                        Dicas ao vivo da galera do bairro sobre promoções e locais abertos.
                      </p>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: realtimeLive ? '#DCFCE7' : '#F3F4F6',
                          color: realtimeLive ? '#166534' : '#6B7280',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {realtimeLive ? '● Ao vivo' : 'Conectando'}
                      </span>
                    </div>

                    <div className="rango-hide-scroll" style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
                      {chatNeighborhoodOptions.map((item) => {
                        const active = chatNeighborhoodFilter === item;
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setChatNeighborhoodFilter(item)}
                            style={{
                              flex: '0 0 auto',
                              minHeight: 32,
                              padding: '0 10px',
                              borderRadius: 999,
                              border: active ? 'none' : '1px solid #F2E6DC',
                              background: active ? '#FF5A1F' : '#FFFFFF',
                              color: active ? '#FFFFFF' : '#57534E',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {item === 'all' ? 'Todos os bairros' : item}
                          </button>
                        );
                      })}
                    </div>

                    <form onSubmit={handleSendLocalChat} style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Compartilhe uma dica local..."
                        style={{
                          flex: 1,
                          minHeight: 42,
                          padding: '0 12px',
                          borderRadius: 12,
                          border: '1px solid #EAD8CA',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={cooldownRemaining > 0}
                        style={{
                          minHeight: 42,
                          padding: '0 14px',
                          borderRadius: 12,
                          border: 'none',
                          background: cooldownRemaining > 0 ? '#9CA3AF' : '#FF5A1F',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          cursor: cooldownRemaining > 0 ? 'not-allowed' : 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {cooldownRemaining > 0 ? `Aguarde ${cooldownRemaining}s` : 'Postar'}
                      </button>
                    </form>

                    {chatFeedback ? (
                      <div
                        role="alert"
                        style={{
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: '#B91C1C',
                          background: '#FEF2F2',
                          padding: '6px 10px',
                          borderRadius: 10,
                        }}
                      >
                        {chatFeedback}
                      </div>
                    ) : null}

                    {visibleCommunityMsgs.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          background: '#FFFFFF',
                          borderRadius: 14,
                          padding: 12,
                          border: '1px solid #F2E6DC',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                          <strong style={{ color: '#EA460B' }}>{m.author_name}</strong>
                          <span style={{ color: '#78716C' }}>{m.neighborhood}</span>
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: '0.84rem' }}>{m.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'ads' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 900 }}>
                    Parceiros & Apoio ao Rango
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#78716C' }}>
                    Mantemos anúncios discretos aqui e em faixas leves para não cobrar taxas dos botecos locais.
                  </p>
                </div>
                {feed.ads.map((ad) => (
                  <AdBannerSlot key={ad.id} ad={ad} />
                ))}
              </div>
            )}

            {tab === 'account' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {user ? (
                  <>
                    <div
                      style={{
                        background: '#FFFFFF',
                        padding: 16,
                        borderRadius: 20,
                        border: '1px solid #F2E6DC',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#78716C' }}>Conectado como</div>
                          <strong>{user.email}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => supabase.auth.signOut()}
                          style={{
                            padding: '8px 12px',
                            borderRadius: 10,
                            border: '1px solid #F2E6DC',
                            background: '#FFF0E8',
                            color: '#E11D48',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Sair
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <input
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Seu nome"
                          style={{ minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                        />
                        <input
                          value={neighborhood}
                          onChange={(e) => setNeighborhood(e.target.value)}
                          placeholder="Seu bairro"
                          style={{ minHeight: 40, padding: '0 10px', borderRadius: 10, border: '1px solid #EAD8CA' }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await persistPreferences(neighborhood, tasteTags, displayName);
                          setAuthMsg('Perfil sincronizado no Supabase!');
                        }}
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
                        Salvar Perfil & Bairro
                      </button>
                      {authMsg ? (
                        <div style={{ fontSize: '0.76rem', color: '#166534', fontWeight: 700 }}>
                          {authMsg}
                        </div>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      background: '#FFFFFF',
                      padding: 16,
                      borderRadius: 20,
                      border: '1px solid #F2E6DC',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900 }}>
                      Login Simples Rango
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#78716C' }}>
                      Entre com Google, Link Mágico ou e-mail para favoritar e avaliar locais.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleOAuth}
                      style={{
                        minHeight: 42,
                        borderRadius: 12,
                        border: '1px solid #EAD8CA',
                        background: '#FFFFFF',
                        color: '#1C1917',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🔵 Continuar com Google
                    </button>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      style={{ minHeight: 42, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }}
                    />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Senha (ou use Link Mágico abaixo)"
                      style={{ minHeight: 42, padding: '0 12px', borderRadius: 12, border: '1px solid #EAD8CA' }}
                    />
                    {authMsg ? (
                      <div style={{ fontSize: '0.78rem', color: '#E11D48', fontWeight: 700 }}>
                        {authMsg}
                      </div>
                    ) : null}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleAuth('login')}
                        style={{
                          flex: 1,
                          minHeight: 42,
                          borderRadius: 12,
                          border: 'none',
                          background: 'linear-gradient(135deg, #FF5A1F, #E11D48)',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Entrar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAuth('signup')}
                        style={{
                          flex: 1,
                          minHeight: 42,
                          borderRadius: 12,
                          border: '1px solid #FF5A1F',
                          background: '#FFFFFF',
                          color: '#FF5A1F',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Criar Conta
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAuth('magic')}
                      style={{
                        minHeight: 38,
                        borderRadius: 10,
                        border: 'none',
                        background: '#FFF0E8',
                        color: '#EA460B',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                      }}
                    >
                      ✨ Enviar Link Mágico por E-mail
                    </button>
                  </div>
                )}

                {/* Perfil de gostos para IA */}
                <div
                  style={{
                    background: '#FFFFFF',
                    padding: 16,
                    borderRadius: 20,
                    border: '1px solid #F2E6DC',
                  }}
                >
                  <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem', fontWeight: 900 }}>
                    Seu Estilo (usado pela Rango IA)
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {TASTE_TAG_OPTIONS.map((tag) => {
                      const active = tasteTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? tasteTags.filter((t) => t !== tag)
                              : [...tasteTags, tag];
                            persistPreferences(neighborhood, next);
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 999,
                            border: active ? '1.5px solid #E11D48' : '1px solid #E7D7CB',
                            background: active ? '#FFE4E8' : '#FFFFFF',
                            color: active ? '#BE123C' : '#57534E',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Favoritos */}
                <div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '0.96rem', fontWeight: 900 }}>
                    ❤️ Seus Favoritos ({favoriteIds.length})
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {feed.allEstablishments
                      .filter((e) => favoriteIds.includes(e.id))
                      .map((est) => (
                        <EstablishmentCard
                          key={est.id}
                          establishment={est}
                          isFavorite
                          onToggleFavorite={handleToggleFavorite}
                          onOpen={openEstablishment}
                        />
                      ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <TasteOnboardingSheet
        open={showOnboarding}
        initialNeighborhood={neighborhood}
        initialTasteTags={tasteTags}
        onClose={() => {
          setShowOnboarding(false);
          try {
            localStorage.setItem('rango_onboarding_v1', '1');
          } catch {
            // ignore
          }
        }}
        onSave={(nextNeigh, nextTags) => persistPreferences(nextNeigh, nextTags)}
      />

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navegação Principal Rango"
        style={{
          position: 'fixed',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 480,
          zIndex: 1100,
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid #F2E6DC',
          padding: '8px 6px calc(8px + env(safe-area-inset-bottom, 0px))',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 4,
        }}
      >
        {(
          [
            { id: 'home', icon: '🏠', label: 'Início' },
            { id: 'map', icon: '🗺️', label: 'Mapa' },
            { id: 'ai', icon: '✨', label: 'IA/Chat' },
            { id: 'ads', icon: '📣', label: 'Parceiros' },
            { id: 'account', icon: '👤', label: 'Conta' },
          ] as const
        ).map((item) => {
          const isActive = tab === item.id && !activeEstablishment;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveEstablishment(null);
                setTab(item.id);
              }}
              style={{
                minHeight: 46,
                border: 'none',
                background: isActive ? '#FFF0E8' : 'transparent',
                borderRadius: 12,
                color: isActive ? '#E11D48' : '#78716C',
                fontWeight: isActive ? 900 : 700,
                fontSize: '0.7rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                cursor: 'pointer',
              }}
            >
              <span style={{ fontSize: '1.05rem' }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
