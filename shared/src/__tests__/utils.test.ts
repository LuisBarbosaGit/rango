import { describe, expect, it } from 'vitest';
import {
  buildMapsDirectionsLinks,
  buildShareEstablishmentData,
  buildWhatsAppLink,
  calculateDistanceKm,
  clusterMapEstablishments,
  estimateAiCostPer1kBRL,
  estimatePromptTokens,
  formatPriceBRL,
  generateEstablishmentHighlightTags,
  getChatCooldownRemainingSeconds,
  getOpeningStatus,
  isBkoSurface,
  resolvePresetLocation,
  sanitizeCommunityMessage,
  selectDailyHighlights,
  sortEstablishmentsByProximity,
} from '../utils';
import { FALLBACK_ESTABLISHMENTS } from '../constants';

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

  it('resolves CEP prefixes and neighborhood presets', () => {
    expect(resolvePresetLocation('05422-010')?.label).toBe('Pinheiros / Vila Madalena');
    expect(resolvePresetLocation('Vila Mariana')?.label).toBe('Vila Mariana');
    expect(resolvePresetLocation('bairro inexistente xyz')).toBeNull();
  });

  it('sorts establishments by proximity without mutating input', () => {
    const sample = FALLBACK_ESTABLISHMENTS.slice(0, 4);
    const pinheirosCoords = { latitude: -23.5616, longitude: -46.6915 };
    const sorted = sortEstablishmentsByProximity(sample, pinheirosCoords);
    expect(sorted).toHaveLength(sample.length);
    const firstDist = calculateDistanceKm(
      pinheirosCoords.latitude,
      pinheirosCoords.longitude,
      sorted[0].latitude,
      sorted[0].longitude,
    );
    const lastDist = calculateDistanceKm(
      pinheirosCoords.latitude,
      pinheirosCoords.longitude,
      sorted[sorted.length - 1].latitude,
      sorted[sorted.length - 1].longitude,
    );
    expect(firstDist).toBeLessThanOrEqual(lastDist);
  });

  it('clusters nearby map establishments at low zoom and unclusters at high zoom', () => {
    const sample = FALLBACK_ESTABLISHMENTS;
    const zoomedOut = clusterMapEstablishments(sample, 11);
    const zoomedIn = clusterMapEstablishments(sample, 16);
    expect(zoomedIn.every((item) => item.kind === 'pin')).toBe(true);
    expect(zoomedIn).toHaveLength(sample.length);
    expect(zoomedOut.length).toBeLessThanOrEqual(zoomedIn.length);
    expect(zoomedOut.some((item) => item.kind === 'cluster')).toBe(true);
  });

  it('builds deep-link share metadata and WhatsApp share URL', () => {
    const est = FALLBACK_ESTABLISHMENTS[0];
    const data = buildShareEstablishmentData(est, 'https://rango-app-gilt.vercel.app/');
    expect(data.url).toBe(`https://rango-app-gilt.vercel.app/?local=${encodeURIComponent(est.slug)}`);
    expect(data.whatsappShareUrl).toContain('https://wa.me/?text=');
    expect(decodeURIComponent(data.whatsappShareUrl)).toContain(est.name);
  });

  it('filters community profanity and enforces 15s chat cooldown', () => {
    const ok = sanitizeCommunityMessage('   Torresmo bem crocante agora no Zé!  ');
    expect(ok.blocked).toBe(false);
    expect(ok.cleanText).toBe('Torresmo bem crocante agora no Zé!');

    const bad = sanitizeCommunityMessage('Atendimento uma merda seu arrombado');
    expect(bad.blocked).toBe(true);
    expect(bad.reason).toContain('filtro');

    const tooShort = sanitizeCommunityMessage(' ');
    expect(tooShort.blocked).toBe(true);

    expect(getChatCooldownRemainingSeconds(null, 20000)).toBe(0);
    expect(getChatCooldownRemainingSeconds(10000, 15000, 15)).toBe(10);
    expect(getChatCooldownRemainingSeconds(10000, 26000, 15)).toBe(0);
  });

  it('estimates AI tokens, cost per 1k calls, highlight tags, and daily picks', () => {
    expect(estimatePromptTokens('')).toBe(0);
    expect(estimatePromptTokens('Boteco barato em Pinheiros')).toBeGreaterThan(4);
    expect(estimateAiCostPer1kBRL(600, 450, 'gemini-2.5-flash-lite')).toBeGreaterThan(0);

    const est = FALLBACK_ESTABLISHMENTS[0];
    const tags = generateEstablishmentHighlightTags(est);
    expect(tags.length).toBeGreaterThan(0);
    expect(tags.length).toBeLessThanOrEqual(2);

    const customEst = { ...est, ai_tags: ['Happy Hour', 'Torresmo Top', 'Extra'] };
    expect(generateEstablishmentHighlightTags(customEst)).toEqual([
      'Happy Hour',
      'Torresmo Top',
    ]);

    const picks = selectDailyHighlights(FALLBACK_ESTABLISHMENTS, new Date('2026-12-10T15:00:00Z'), 3);
    expect(picks).toHaveLength(3);
  });
});
