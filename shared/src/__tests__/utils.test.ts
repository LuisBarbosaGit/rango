import { describe, expect, it } from 'vitest';
import {
  buildMapsDirectionsLinks,
  buildWhatsAppLink,
  calculateDistanceKm,
  formatPriceBRL,
  getOpeningStatus,
  isBkoSurface,
} from '../utils';

describe('Rango shared utilities', () => {
  it('builds valid wa.me links with per-item quantity message', () => {
    const url = buildWhatsAppLink('(11) 99123-4501', 'Boteco do Zé', null, 'Torresmo', 2);
    expect(url).toContain('https://wa.me/5511991234501?text=');
    const decoded = decodeURIComponent(url);
    expect(decoded).toContain('Boteco do Zé');
    expect(decoded).toContain('2x Torresmo');
  });

  it('builds Google Maps and Waze direction URLs', () => {
    const links = buildMapsDirectionsLinks(-23.5565, -46.6622, 'Rua Augusta, 1420');
    expect(links.googleMapsUrl).toContain('-23.5565,-46.6622');
    expect(links.wazeUrl).toContain('waze.com/ul?ll=-23.5565,-46.6622');
  });

  it('calculates reasonable Haversine distance in São Paulo', () => {
    const dist = calculateDistanceKm(-23.5565, -46.6622, -23.5882, -46.6349);
    expect(dist).toBeGreaterThan(3.5);
    expect(dist).toBeLessThan(6.0);
  });

  it('evaluates America/Sao_Paulo opening hours and closing-soon warning', () => {
    const hours = { sex: '18:00 - 02:00' };
    // 2026-12-12T02:30:00Z is Friday 23:30 in America/Sao_Paulo (UTC-3)
    const lateFridaySp = new Date('2026-12-12T02:30:00Z');
    const openRes = getOpeningStatus(hours, lateFridaySp, 'America/Sao_Paulo');
    expect(openRes.isOpen).toBe(true);
    expect(openRes.closingSoon).toBe(false);

    // 2026-12-12T04:30:00Z is Saturday 01:30 in America/Sao_Paulo -> 30 min before 02:00 close
    const closingSoonSp = new Date('2026-12-12T04:30:00Z');
    const soonRes = getOpeningStatus(
      { sab: '12:00 - 02:00' },
      closingSoonSp,
      'America/Sao_Paulo',
    );
    expect(soonRes.isOpen).toBe(true);
    expect(soonRes.closingSoon).toBe(true);
    expect(soonRes.minutesUntilClose).toBe(30);
    expect(soonRes.label).toContain('Fecha em 30 min');
  });

  it('detects BKO subdomain and /bko path reliably', () => {
    expect(isBkoSurface('bko.rango.com.br', '/')).toBe(true);
    expect(isBkoSurface('rango.com.br', '/bko')).toBe(true);
    expect(isBkoSurface('rango.com.br', '/')).toBe(false);
    expect(isBkoSurface('localhost', '/', 'bko')).toBe(true);
  });

  it('formats BRL currency cleanly', () => {
    expect(formatPriceBRL(32.9)).toContain('32,90');
  });
});
