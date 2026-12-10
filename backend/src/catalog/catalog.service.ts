import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  calculateDistanceKm,
  FALLBACK_HOME_FEED,
  type Establishment,
  type HomeFeedPayload,
  type MenuItem,
} from '@rango/shared';
import { SupabaseService } from '../supabase/supabase.service.js';

@Injectable()
export class CatalogService {
  constructor(private readonly supabase: SupabaseService) {}

  async getHomeFeed(): Promise<HomeFeedPayload> {
    const client = this.supabase.getPublicClient();

    try {
      const [bannersRes, catsRes, estRes, menuRes, eventsRes, adsRes] =
        await Promise.all([
          client
            .from('banners')
            .select('*')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
          client
            .from('categories')
            .select('*')
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
          client
            .from('establishments')
            .select('*, categories(name, slug)')
            .eq('is_active', true)
            .order('is_featured', { ascending: false })
            .order('avg_rating', { ascending: false }),
          client
            .from('menu_items')
            .select('*, establishments(name, slug)')
            .eq('is_recommended', true)
            .eq('is_available', true)
            .order('sort_order', { ascending: true })
            .limit(12),
          client
            .from('events')
            .select('*, establishments(name, slug)')
            .eq('is_active', true)
            .order('event_date', { ascending: true })
            .limit(8),
          client.from('ad_placements').select('*').eq('is_active', true),
        ]);

      if (estRes.error || !estRes.data?.length) {
        return FALLBACK_HOME_FEED;
      }

      const establishments: Establishment[] = estRes.data.map((row: any) => ({
        ...row,
        category_name: row.categories?.name,
        category_slug: row.categories?.slug,
      }));

      const recommendedProducts: MenuItem[] = (menuRes.data || []).map((row: any) => ({
        ...row,
        establishment_name: row.establishments?.name,
        establishment_slug: row.establishments?.slug,
      }));

      const events = (eventsRes.data || []).map((row: any) => ({
        ...row,
        establishment_name: row.establishments?.name,
        establishment_slug: row.establishments?.slug,
      }));

      return {
        banners: bannersRes.data || FALLBACK_HOME_FEED.banners,
        categories: catsRes.data || FALLBACK_HOME_FEED.categories,
        dailyPicks: establishments.filter((e) => e.is_daily_pick),
        featuredEstablishments: establishments.filter((e) => e.is_featured),
        allEstablishments: establishments,
        recommendedProducts,
        events,
        ads: adsRes.data || FALLBACK_HOME_FEED.ads,
      };
    } catch {
      return FALLBACK_HOME_FEED;
    }
  }

  async listEstablishments(filters: {
    q?: string;
    category?: string;
    dailyPick?: boolean;
  }): Promise<Establishment[]> {
    const queryTerm = filters.q?.trim() || '';
    if (queryTerm.length >= 2) {
      try {
        const client = this.supabase.getPublicClient();
        const { data: rpcRows, error } = await client.rpc('search_establishments', {
          p_query: queryTerm,
        });
        if (!error && Array.isArray(rpcRows)) {
          const feed = await this.getHomeFeed();
          const byId = new Map(feed.allEstablishments.map((e) => [e.id, e]));
          let matches = rpcRows.map((r: any) => byId.get(r.id) || (r as Establishment));
          if (filters.category) {
            matches = matches.filter((e) => e.category_slug === filters.category);
          }
          if (filters.dailyPick) {
            matches = matches.filter((e) => e.is_daily_pick);
          }
          return matches;
        }
      } catch {
        // fallback to in-memory filter
      }
    }

    const feed = await this.getHomeFeed();
    let list = feed.allEstablishments;

    if (filters.category) {
      list = list.filter((e) => e.category_slug === filters.category);
    }
    if (filters.dailyPick) {
      list = list.filter((e) => e.is_daily_pick);
    }
    if (queryTerm) {
      const term = queryTerm.toLowerCase();
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(term) ||
          e.short_description.toLowerCase().includes(term) ||
          e.neighborhood.toLowerCase().includes(term) ||
          (e.category_name || '').toLowerCase().includes(term),
      );
    }
    return list;
  }

  async getNearby(
    lat: number,
    lng: number,
    radiusKm = 15,
    categorySlug?: string,
  ): Promise<Establishment[]> {
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      throw new BadRequestException('Invalid coordinates');
    }

    const client = this.supabase.getPublicClient();
    const { data, error } = await client.rpc('get_nearby_establishments', {
      p_lat: lat,
      p_lng: lng,
      p_radius_km: radiusKm,
      p_category_slug: categorySlug || null,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      return data as Establishment[];
    }

    const feed = await this.getHomeFeed();
    return feed.allEstablishments
      .filter((e) => !categorySlug || e.category_slug === categorySlug)
      .map((e) => ({
        ...e,
        distance_km: calculateDistanceKm(lat, lng, e.latitude, e.longitude),
      }))
      .filter((e) => (e.distance_km ?? 999) <= radiusKm)
      .sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
  }

  async getEstablishmentDetail(slug: string): Promise<Establishment> {
    const client = this.supabase.getPublicClient();
    const { data: est, error } = await client
      .from('establishments')
      .select('*, categories(name, slug)')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !est) {
      const fallback = FALLBACK_HOME_FEED.allEstablishments.find(
        (e) => e.slug === slug,
      );
      if (!fallback) throw new NotFoundException('Estabelecimento não encontrado');
      return {
        ...fallback,
        menu_items: FALLBACK_HOME_FEED.recommendedProducts.filter(
          (m) => m.establishment_id === fallback.id,
        ),
        photos: [
          {
            id: `photo-${fallback.id}`,
            establishment_id: fallback.id,
            image_url: fallback.cover_image_url,
            caption: 'Fachada',
            sort_order: 1,
          },
        ],
        reviews: [],
      };
    }

    const [photosRes, menuRes, reviewsRes] = await Promise.all([
      client
        .from('establishment_photos')
        .select('*')
        .eq('establishment_id', est.id)
        .order('sort_order', { ascending: true }),
      client
        .from('menu_items')
        .select('*')
        .eq('establishment_id', est.id)
        .eq('is_available', true)
        .order('sort_order', { ascending: true }),
      client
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
      photos: photosRes.data || [],
      menu_items: menuRes.data || [],
      reviews: reviewsRes.data || [],
    };
  }

  async trackWhatsAppClick(establishmentId: string, surface = 'api'): Promise<{ ok: boolean }> {
    const client = this.supabase.getPublicClient();
    await client.from('whatsapp_click_logs').insert({
      establishment_id: establishmentId,
      source_surface: surface,
    });
    return { ok: true };
  }
}
