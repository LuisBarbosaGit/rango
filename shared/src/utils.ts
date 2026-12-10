import { NEIGHBORHOOD_COORDS_PRESETS } from './constants.js';
import type { Establishment, OpeningHoursMap } from './types.js';

export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '5511999999999';
  return digits.startsWith('55') ? digits : `55${digits}`;
}

export function buildWhatsAppLink(
  whatsappNumber: string,
  establishmentName: string,
  customMessage?: string | null,
  itemName?: string,
  quantity = 1,
): string {
  const clean = sanitizeWhatsAppNumber(whatsappNumber);
  const safeQty = Math.max(1, Math.floor(quantity || 1));
  const fullMessage = itemName
    ? `Olá! Vi o ${establishmentName} no Rango e quero pedir: ${safeQty}x ${itemName}.`
    : customMessage?.trim() ||
      `Olá! Vi o ${establishmentName} no Rango e gostaria de fazer um pedido.`;
  return `https://wa.me/${clean}?text=${encodeURIComponent(fullMessage)}`;
}

export function buildMapsDirectionsLinks(
  lat: number,
  lng: number,
  address?: string,
): { googleMapsUrl: string; wazeUrl: string } {
  const coords = `${lat},${lng}`;
  const query = address ? encodeURIComponent(`${address}`) : coords;
  return {
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${coords}&query_place_id=${query}`,
    wazeUrl: `https://waze.com/ul?ll=${coords}&navigate=yes`,
  };
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

const WEEKDAY_MAP: Record<string, string> = {
  sun: 'dom',
  mon: 'seg',
  tue: 'ter',
  wed: 'qua',
  thu: 'qui',
  fri: 'sex',
  sat: 'sab',
};

function getZonedDayAndMinutes(
  now: Date,
  timeZone: string,
): { dayKey: string; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const weekday = parts.find((p) => p.type === 'weekday')?.value.toLowerCase().slice(0, 3) || 'mon';
    const hourRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

    return {
      dayKey: WEEKDAY_MAP[weekday] || 'seg',
      minutes: hour * 60 + minute,
    };
  } catch {
    const fallbackKeys = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
    return {
      dayKey: fallbackKeys[now.getDay()] ?? 'seg',
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }
}

export interface OpeningStatusResult {
  isOpen: boolean;
  closingSoon: boolean;
  minutesUntilClose: number | null;
  label: string;
  todaySchedule: string;
}

export function getOpeningStatus(
  openingHours: OpeningHoursMap,
  now: Date = new Date(),
  timeZone = 'America/Sao_Paulo',
): OpeningStatusResult {
  const { dayKey, minutes: currentMinutes } = getZonedDayAndMinutes(now, timeZone);
  const schedule = openingHours?.[dayKey] ?? 'Consultar WhatsApp';

  if (!schedule || schedule.toLowerCase().includes('fechado')) {
    return {
      isOpen: false,
      closingSoon: false,
      minutesUntilClose: null,
      label: 'Fechado hoje',
      todaySchedule: schedule || 'Fechado',
    };
  }

  const match = schedule.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!match) {
    return {
      isOpen: true,
      closingSoon: false,
      minutesUntilClose: null,
      label: schedule,
      todaySchedule: schedule,
    };
  }

  const startMinutes = Number(match[1]) * 60 + Number(match[2]);
  let endMinutes = Number(match[3]) * 60 + Number(match[4]);

  if (endMinutes <= startMinutes) {
    endMinutes += 24 * 60;
  }

  const normalizedNow =
    currentMinutes < startMinutes && endMinutes > 24 * 60
      ? currentMinutes + 24 * 60
      : currentMinutes;

  const isOpen = normalizedNow >= startMinutes && normalizedNow <= endMinutes;
  const minutesUntilClose = isOpen ? endMinutes - normalizedNow : null;
  const closingSoon =
    isOpen && minutesUntilClose !== null && minutesUntilClose > 0 && minutesUntilClose <= 45;

  return {
    isOpen,
    closingSoon,
    minutesUntilClose,
    label: isOpen
      ? closingSoon
        ? `Fecha em ${minutesUntilClose} min • ${schedule}`
        : `Aberto • ${schedule}`
      : `Fechado agora • ${schedule}`,
    todaySchedule: schedule,
  };
}

export function formatPriceBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatPriceTier(tier: number): string {
  return '$'.repeat(Math.min(4, Math.max(1, tier)));
}

export function isBkoSurface(
  hostname: string,
  pathname: string,
  surfaceEnv?: string,
): boolean {
  if (surfaceEnv === 'bko') return true;
  if (hostname.toLowerCase().startsWith('bko.')) return true;
  if (pathname === '/bko' || pathname.startsWith('/bko/')) return true;
  return false;
}

function normalizeSearchToken(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function resolvePresetLocation(
  query: string,
): { latitude: number; longitude: number; label: string } | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 3) {
    const prefix3 = digits.slice(0, 3);
    const byCep = NEIGHBORHOOD_COORDS_PRESETS.find((preset) =>
      preset.cepPrefixes.includes(prefix3),
    );
    if (byCep) {
      return {
        latitude: byCep.latitude,
        longitude: byCep.longitude,
        label: byCep.label,
      };
    }
  }

  const normalized = normalizeSearchToken(trimmed);
  const byName = NEIGHBORHOOD_COORDS_PRESETS.find(
    (preset) =>
      normalizeSearchToken(preset.label).includes(normalized) ||
      preset.keywords.some((kw) => normalized.includes(kw) || kw.includes(normalized)),
  );
  if (!byName) return null;

  return {
    latitude: byName.latitude,
    longitude: byName.longitude,
    label: byName.label,
  };
}

export function sortEstablishmentsByProximity(
  establishments: Establishment[],
  coords: { latitude: number; longitude: number },
): Establishment[] {
  return [...establishments].sort(
    (a, b) =>
      calculateDistanceKm(coords.latitude, coords.longitude, a.latitude, a.longitude) -
      calculateDistanceKm(coords.latitude, coords.longitude, b.latitude, b.longitude),
  );
}

export type MapClusterItem =
  | {
      kind: 'cluster';
      id: string;
      latitude: number;
      longitude: number;
      count: number;
      establishments: Establishment[];
    }
  | {
      kind: 'pin';
      id: string;
      latitude: number;
      longitude: number;
      establishment: Establishment;
    };

export function clusterMapEstablishments(
  establishments: Establishment[],
  zoom: number,
): MapClusterItem[] {
  if (zoom >= 15) {
    return establishments.map((establishment) => ({
      kind: 'pin',
      id: establishment.id,
      latitude: establishment.latitude,
      longitude: establishment.longitude,
      establishment,
    }));
  }

  const cellSizeDeg =
    zoom <= 11 ? 0.045 : zoom <= 12 ? 0.025 : zoom <= 13 ? 0.014 : 0.008;

  const buckets = new Map<string, Establishment[]>();
  for (const est of establishments) {
    const row = Math.floor(est.latitude / cellSizeDeg);
    const col = Math.floor(est.longitude / cellSizeDeg);
    const key = `${row}:${col}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.push(est);
    } else {
      buckets.set(key, [est]);
    }
  }

  const items: MapClusterItem[] = [];
  for (const [key, group] of buckets.entries()) {
    if (group.length === 1) {
      const est = group[0];
      items.push({
        kind: 'pin',
        id: est.id,
        latitude: est.latitude,
        longitude: est.longitude,
        establishment: est,
      });
      continue;
    }
    const latSum = group.reduce((sum, item) => sum + item.latitude, 0);
    const lngSum = group.reduce((sum, item) => sum + item.longitude, 0);
    items.push({
      kind: 'cluster',
      id: `cluster-${key}`,
      latitude: latSum / group.length,
      longitude: lngSum / group.length,
      count: group.length,
      establishments: group,
    });
  }

  return items;
}

export function buildShareEstablishmentData(
  establishment: Pick<Establishment, 'name' | 'slug' | 'neighborhood' | 'city'>,
  baseUrl = 'https://rango-app-gilt.vercel.app',
): {
  url: string;
  title: string;
  text: string;
  whatsappShareUrl: string;
} {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const url = `${cleanBase}/?local=${encodeURIComponent(establishment.slug)}`;
  const title = `${establishment.name} no Rango`;
  const text = `Olha esse achado em ${establishment.neighborhood}: ${establishment.name} — chama direto no WhatsApp pelo Rango!`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  return { url, title, text, whatsappShareUrl };
}

const PROFANITY_TERMS = [
  'porra',
  'caralho',
  'puta',
  'merda',
  'bosta',
  'arrombado',
  'arrombada',
  'cuzao',
  'fdp',
  'filho da puta',
  'desgraca',
  'desgracado',
  'otario',
  'vagabundo',
  'vagabunda',
  'corno',
  'viado',
  'imbecil',
  'idiota',
  'babaca',
  'pau no cu',
  'vai se foder',
  'foda-se',
  'fodase',
  'cacete',
  'piranha',
  'bicha',
];

export function sanitizeCommunityMessage(raw: string): {
  cleanText: string;
  blocked: boolean;
  reason?: string;
} {
  const cleanText = raw.replace(/\s+/g, ' ').trim();
  if (cleanText.length < 2) {
    return {
      cleanText,
      blocked: true,
      reason: 'Digite pelo menos 2 caracteres para enviar uma dica.',
    };
  }
  if (cleanText.length > 500) {
    return {
      cleanText: cleanText.slice(0, 500),
      blocked: true,
      reason: 'Mensagem muito longa (máximo 500 caracteres).',
    };
  }

  const normalized = normalizeSearchToken(cleanText);
  const words = normalized.split(/[^a-z0-9]+/).filter(Boolean);
  const matched = PROFANITY_TERMS.find((term) =>
    term.includes(' ')
      ? normalized.includes(term)
      : words.includes(term),
  );

  if (matched) {
    return {
      cleanText,
      blocked: true,
      reason: 'Mensagem bloqueada pelo filtro de respeito da comunidade Rango.',
    };
  }

  return { cleanText, blocked: false };
}

export function getChatCooldownRemainingSeconds(
  lastSentAtMs: number | null,
  nowMs: number = Date.now(),
  cooldownSeconds = 15,
): number {
  if (!lastSentAtMs) return 0;
  const elapsedMs = nowMs - lastSentAtMs;
  const remainingMs = cooldownSeconds * 1000 - elapsedMs;
  if (remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / 1000);
}

export function estimatePromptTokens(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return Math.max(1, Math.ceil(clean.length / 3.8));
}

export function estimateAiCostPer1kBRL(
  inputTokens: number,
  outputTokens: number,
  model: string,
): number {
  const lower = (model || '').toLowerCase();
  const isLite = lower.includes('lite') || lower.includes('mini') || lower.includes('8b');
  const usdPerMillionIn = isLite ? 0.1 : 0.35;
  const usdPerMillionOut = isLite ? 0.4 : 1.2;
  const usdSingle =
    (Math.max(0, inputTokens) / 1_000_000) * usdPerMillionIn +
    (Math.max(0, outputTokens) / 1_000_000) * usdPerMillionOut;
  const brlPer1k = usdSingle * 1000 * 5.8;
  return Number(brlPer1k.toFixed(2));
}

export function generateEstablishmentHighlightTags(
  establishment: Establishment,
): string[] {
  if (Array.isArray(establishment.ai_tags) && establishment.ai_tags.length > 0) {
    return establishment.ai_tags.filter(Boolean).slice(0, 2);
  }

  const tags: string[] = [];
  const text = `${establishment.establishment_type} ${establishment.short_description} ${establishment.category_name || ''}`.toLowerCase();
  const status = getOpeningStatus(establishment.opening_hours);

  if (text.includes('boteco') || text.includes('bar') || text.includes('cerveja') || text.includes('chopp')) {
    tags.push('Ideal pra happy hour');
  } else if (text.includes('deposito') || text.includes('bebida')) {
    tags.push('Entrega rápida no Whats');
  }

  if (establishment.price_tier <= 2) {
    tags.push('Preço camarada');
  } else if (establishment.avg_rating >= 4.7) {
    tags.push('Nota alta no bairro');
  }

  if (tags.length < 2 && status.isOpen) {
    tags.push('Aberto agora');
  }

  if (tags.length < 2 && establishment.is_daily_pick) {
    tags.push('Destaque de hoje');
  }

  if (tags.length === 0) {
    tags.push('Chama no Whats direto');
  }

  return Array.from(new Set(tags)).slice(0, 2);
}

export function selectDailyHighlights(
  establishments: Establishment[],
  now: Date = new Date(),
  limit = 5,
): Establishment[] {
  const daySeed = now.getUTCFullYear() * 400 + now.getUTCMonth() * 31 + now.getUTCDate();
  return [...establishments]
    .sort((a, b) => {
      const score = (est: Establishment) => {
        const open = getOpeningStatus(est.opening_hours, now).isOpen ? 2.5 : 0;
        const daily = est.is_daily_pick ? 3.0 : 0;
        const featured = est.is_featured ? 1.2 : 0;
        const hashOffset =
          ((est.slug.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) + daySeed) % 10) * 0.05;
        return Number(est.avg_rating || 4.5) + open + daily + featured + hashOffset;
      };
      return score(b) - score(a);
    })
    .slice(0, Math.max(1, limit));
}
