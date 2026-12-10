import { createClient } from '@supabase/supabase-js';
import {
  FALLBACK_COMMUNITY_MESSAGES,
  FALLBACK_HOME_FEED,
  type AiRecommendationRequest,
  type AiRecommendationResponse,
  type CommunityMessage,
  type Establishment,
  type HomeFeedPayload,
} from '@rango/shared';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://asdtroxvtlxntiqfthbx.supabase.co';
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_4INS92HDIRIYvA9VRTxiTg_2SKCM6BX';
export const API_URL = import.meta.env.VITE_API_URL || '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export async function fetchSiteHome(): Promise<HomeFeedPayload> {
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/api/home`);
      if (res.ok) return (await res.json()) as HomeFeedPayload;
    } catch {
      // fallback to direct Supabase query
    }
  }

  try {
    const [bannersRes, catsRes, estRes, menuRes, eventsRes, adsRes] =
      await Promise.all([
        supabase.from('banners').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
        supabase
          .from('establishments')
          .select('*, categories(name, slug)')
          .eq('is_active', true)
          .order('is_featured', { ascending: false })
          .order('avg_rating', { ascending: false }),
        supabase
          .from('menu_items')
          .select('*, establishments(name, slug)')
          .eq('is_recommended', true)
          .eq('is_available', true)
          .order('sort_order')
          .limit(12),
        supabase
          .from('events')
          .select('*, establishments(name, slug)')
          .eq('is_active', true)
          .order('event_date')
          .limit(8),
        supabase.from('ad_placements').select('*').eq('is_active', true),
      ]);

    if (estRes.error || !estRes.data?.length) return FALLBACK_HOME_FEED;

    const allEstablishments: Establishment[] = estRes.data.map((r: any) => ({
      ...r,
      category_name: r.categories?.name,
      category_slug: r.categories?.slug,
    }));

    return {
      banners: bannersRes.data?.length ? bannersRes.data : FALLBACK_HOME_FEED.banners,
      categories: catsRes.data?.length ? catsRes.data : FALLBACK_HOME_FEED.categories,
      dailyPicks: allEstablishments.filter((e) => e.is_daily_pick),
      featuredEstablishments: allEstablishments.filter((e) => e.is_featured),
      allEstablishments,
      recommendedProducts: (menuRes.data || []).map((m: any) => ({
        ...m,
        establishment_name: m.establishments?.name,
        establishment_slug: m.establishments?.slug,
      })),
      events: (eventsRes.data || []).map((ev: any) => ({
        ...ev,
        establishment_name: ev.establishments?.name,
        establishment_slug: ev.establishments?.slug,
      })),
      ads: adsRes.data?.length ? adsRes.data : FALLBACK_HOME_FEED.ads,
    };
  } catch {
    return FALLBACK_HOME_FEED;
  }
}

export async function fetchSiteEstablishmentDetail(
  slug: string,
  fallback?: Establishment,
): Promise<Establishment> {
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/api/establishments/${slug}`);
      if (res.ok) return (await res.json()) as Establishment;
    } catch {
      // fallback
    }
  }

  const { data: est } = await supabase
    .from('establishments')
    .select('*, categories(name, slug)')
    .eq('slug', slug)
    .maybeSingle();

  if (!est) return fallback || FALLBACK_HOME_FEED.allEstablishments[0];

  const [photos, menu, reviews] = await Promise.all([
    supabase
      .from('establishment_photos')
      .select('*')
      .eq('establishment_id', est.id)
      .order('sort_order'),
    supabase
      .from('menu_items')
      .select('*')
      .eq('establishment_id', est.id)
      .eq('is_available', true)
      .order('sort_order'),
    supabase
      .from('reviews')
      .select('*')
      .eq('establishment_id', est.id)
      .eq('is_approved', true)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  return {
    ...est,
    category_name: (est as any).categories?.name,
    category_slug: (est as any).categories?.slug,
    photos: photos.data || [],
    menu_items: menu.data || [],
    reviews: reviews.data || [],
  };
}

export async function askSiteAi(
  payload: AiRecommendationRequest,
  establishments: Establishment[],
): Promise<AiRecommendationResponse> {
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/api/ai/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return (await res.json()) as AiRecommendationResponse;
    } catch {
      // fallback
    }
  }

  const top = establishments.slice(0, 3);
  return {
    reply: `Sugestões no seu bairro:\n${top
      .map((e, i) => `${i + 1}. ${e.name} (${e.neighborhood}) — ${e.short_description}`)
      .join('\n')}`,
    recommendedSlugs: top.map((e) => e.slug),
    mode: 'smart-fallback',
    provider: 'google',
    model: 'gemini-2.5-flash-lite',
  };
}

export async function trackSiteWhatsAppClick(establishmentId: string): Promise<void> {
  try {
    if (API_URL) {
      await fetch(`${API_URL}/api/establishments/${establishmentId}/whatsapp-click`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ surface: 'site' }),
      });
      return;
    }
    await supabase.from('whatsapp_click_logs').insert({
      establishment_id: establishmentId,
      source_surface: 'site',
    });
  } catch {
    // ignore
  }
}

export async function fetchSiteCommunityMessages(): Promise<CommunityMessage[]> {
  try {
    const { data } = await supabase
      .from('community_messages')
      .select('*')
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .limit(12);
    return (data?.length ? data : FALLBACK_COMMUNITY_MESSAGES) as CommunityMessage[];
  } catch {
    return FALLBACK_COMMUNITY_MESSAGES;
  }
}

export async function searchSiteEstablishments(query: string): Promise<Establishment[] | null> {
  const clean = query.trim();
  if (clean.length < 2) return null;

  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/api/establishments?q=${encodeURIComponent(clean)}`);
      if (res.ok) return (await res.json()) as Establishment[];
    } catch {
      // fall through
    }
  }

  try {
    const { data, error } = await supabase.rpc('search_establishments', {
      p_query: clean,
    });
    if (!error && Array.isArray(data)) return data as Establishment[];
  } catch {
    // ignore
  }
  return null;
}
