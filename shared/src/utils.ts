import type { OpeningHoursMap } from './types.js';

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
