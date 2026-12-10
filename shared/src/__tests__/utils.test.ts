import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppLink,
  calculateDistanceKm,
  formatPriceBRL,
  getOpeningStatus,
  isBkoSurface,
} from '../utils';

describe('Rango shared utilities', () => {
  it('builds valid wa.me links with country code and encoded message', () => {
    const url = buildWhatsAppLink('(11) 99123-4501', 'Boteco do Zé', null, 'Torresmo');
    expect(url).toContain('https://wa.me/5511991234501?text=');
    expect(decodeURIComponent(url)).toContain('Boteco do Zé');
    expect(decodeURIComponent(url)).toContain('Torresmo');
  });

  it('calculates reasonable Haversine distance in São Paulo', () => {
    const dist = calculateDistanceKm(-23.5565, -46.6622, -23.5882, -46.6349);
    expect(dist).toBeGreaterThan(3.5);
    expect(dist).toBeLessThan(6.0);
  });

  it('handles overnight opening hours past midnight', () => {
    const hours = { sex: '18:00 - 02:00' };
    // Friday 23:30 (2026-12-11 is Friday)
    const lateFriday = new Date(2026, 11, 11, 23, 30, 0);
    expect(getOpeningStatus(hours, lateFriday).isOpen).toBe(true);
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
