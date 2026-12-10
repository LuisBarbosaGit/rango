export type AiProviderId = 'google' | 'openai' | 'groq' | 'openrouter';

export interface AiModelOption {
  provider: AiProviderId;
  model: string;
  label: string;
  tier: 'economico' | 'equilibrado' | 'avancado';
  description: string;
}

export interface AiSettings {
  id: string;
  provider: AiProviderId;
  model: string;
  fallback_provider?: AiProviderId | null;
  fallback_model?: string | null;
  daily_user_limit?: number;
  temperature: number;
  max_tokens: number;
  system_prompt: string;
  is_enabled: boolean;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon: string;
  image_url?: string | null;
  accent_color: string;
  sort_order: number;
  is_active: boolean;
}

export type OpeningHoursMap = Record<string, string>;

export interface EstablishmentPhoto {
  id: string;
  establishment_id: string;
  image_url: string;
  caption?: string | null;
  sort_order: number;
}

export interface MenuItem {
  id: string;
  establishment_id: string;
  section_name: string;
  name: string;
  description?: string | null;
  price: number;
  promo_price?: number | null;
  image_url?: string | null;
  is_recommended: boolean;
  is_available: boolean;
  sort_order: number;
  establishment_name?: string;
  establishment_slug?: string;
}

export interface Establishment {
  id: string;
  category_id?: string | null;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  establishment_type: string;
  short_description: string;
  description: string;
  whatsapp_number: string;
  whatsapp_message?: string | null;
  phone?: string | null;
  website_url?: string | null;
  instagram_url?: string | null;
  address_line: string;
  neighborhood: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  opening_hours: OpeningHoursMap;
  cover_image_url: string;
  logo_url?: string | null;
  price_tier: 1 | 2 | 3 | 4;
  avg_rating: number;
  review_count: number;
  is_featured: boolean;
  is_daily_pick: boolean;
  daily_pick_note?: string | null;
  ai_tags?: string[];
  whatsapp_clicks?: number;
  is_active: boolean;
  distance_km?: number;
  photos?: EstablishmentPhoto[];
  menu_items?: MenuItem[];
  reviews?: Review[];
}

export type BannerAnimationStyle = 'none' | 'pulse-glow' | 'gradient-shift' | 'float';

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  badge_text?: string | null;
  image_url: string;
  bg_gradient: string;
  animation_style: BannerAnimationStyle;
  cta_label: string;
  target_type: 'establishment' | 'category' | 'url' | 'ai';
  target_value: string;
  placement: 'hero' | 'mid_feed';
  sort_order: number;
  is_active: boolean;
}

export interface EventItem {
  id: string;
  establishment_id?: string | null;
  establishment_name?: string;
  establishment_slug?: string;
  title: string;
  description: string;
  image_url: string;
  event_date: string;
  end_date?: string | null;
  price_label: string;
  is_featured: boolean;
  is_active: boolean;
}

export interface Review {
  id: string;
  establishment_id: string;
  user_id: string;
  author_name: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  admin_reply?: string | null;
  admin_reply_author?: string | null;
  admin_replied_at?: string | null;
  establishment_name?: string;
  created_at: string;
}

export interface CommunityMessage {
  id: string;
  user_id?: string | null;
  author_name: string;
  neighborhood: string;
  establishment_id?: string | null;
  message: string;
  is_hidden?: boolean;
  created_at: string;
}

export interface AdPlacement {
  id: string;
  slot_key: string;
  title: string;
  subtitle?: string | null;
  ad_type: 'google_adsense' | 'partner_banner';
  adsense_client_id?: string | null;
  adsense_slot_id?: string | null;
  banner_image_url?: string | null;
  target_url?: string | null;
  sponsor_name?: string | null;
  placement: 'home_strip' | 'ads_tab' | 'footer_strip';
  is_active: boolean;
}

export interface HomeFeedPayload {
  banners: Banner[];
  categories: Category[];
  dailyPicks: Establishment[];
  featuredEstablishments: Establishment[];
  allEstablishments: Establishment[];
  recommendedProducts: MenuItem[];
  events: EventItem[];
  ads: AdPlacement[];
}

export interface AiRecommendationRequest {
  message: string;
  tasteTags?: string[];
  neighborhood?: string;
  lat?: number;
  lng?: number;
  userKey?: string;
  stream?: boolean;
}

export interface AiRecommendationResponse {
  reply: string;
  recommendedSlugs: string[];
  mode: 'ai' | 'smart-fallback';
  provider: AiProviderId;
  model: string;
  usedFallback?: boolean;
  toolsCalled?: string[];
  estimatedTokens?: number;
  dailyRemaining?: number;
}

export interface AiPlaygroundRequest {
  message: string;
  provider: AiProviderId;
  model: string;
  fallback_provider?: AiProviderId | null;
  fallback_model?: string | null;
  temperature?: number;
  max_tokens?: number;
  system_prompt?: string;
  neighborhood?: string;
  tasteTags?: string[];
}

export interface AiPlaygroundResponse extends AiRecommendationResponse {
  durationMs: number;
}

export interface UserProfile {
  id: string;
  display_name?: string | null;
  avatar_url?: string | null;
  neighborhood: string;
  taste_tags: string[];
  role: 'user' | 'admin';
  created_at?: string;
  updated_at?: string;
}

export type ReportType =
  | 'wrong_hours'
  | 'wrong_whatsapp'
  | 'closed_permanently'
  | 'wrong_address'
  | 'other';

export interface EstablishmentReport {
  id: string;
  establishment_id: string;
  establishment_name?: string;
  user_id?: string | null;
  reporter_name?: string | null;
  report_type: ReportType;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  admin_note?: string | null;
  resolved_at?: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_user_id?: string | null;
  admin_email?: string | null;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ROLE_CHANGE' | 'MODERATE' | string;
  entity_type: string;
  entity_id?: string | null;
  payload: Record<string, unknown>;
  created_at: string;
}
