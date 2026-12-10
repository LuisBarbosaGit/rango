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
): string {
  const clean = sanitizeWhatsAppNumber(whatsappNumber);
  const baseMessage =
    customMessage?.trim() ||
    `Olá! Vi o ${establishmentName} no Rango e gostaria de fazer um pedido.`;
  const fullMessage = itemName
    ? `${baseMessage} Item de interesse: ${itemName}.`
    : baseMessage;
  return `https://wa.me/${clean}?text=${encodeURIComponent(fullMessage)}`;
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

const WEEKDAY_KEYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const;

export function getOpeningStatus(
  openingHours: OpeningHoursMap,
  now: Date = new Date(),
): { isOpen: boolean; label: string; todaySchedule: string } {
  const dayKey = WEEKDAY_KEYS[now.getDay()] ?? 'seg';
  const schedule = openingHours?.[dayKey] ?? 'Consultar WhatsApp';

  if (!schedule || schedule.toLowerCase().includes('fechado')) {
    return { isOpen: false, label: 'Fechado hoje', todaySchedule: schedule || 'Fechado' };
  }

  const match = schedule.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!match) {
    return { isOpen: true, label: schedule, todaySchedule: schedule };
  }

  const startMinutes = Number(match[1]) * 60 + Number(match[2]);
  let endMinutes = Number(match[3]) * 60 + Number(match[4]);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  if (endMinutes <= startMinutes) {
    endMinutes += 24 * 60;
  }

  const normalizedNow =
    currentMinutes < startMinutes && endMinutes > 24 * 60
      ? currentMinutes + 24 * 60
      : currentMinutes;

  const isOpen = normalizedNow >= startMinutes && normalizedNow <= endMinutes;
  return {
    isOpen,
    label: isOpen ? `Aberto • ${schedule}` : `Fechado agora • ${schedule}`,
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
