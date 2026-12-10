import { Injectable } from '@nestjs/common';
import { generateText, jsonSchema, streamText, tool } from 'ai';
import type { Response } from 'express';
import {
  calculateDistanceKm,
  DEFAULT_AI_SETTINGS,
  estimatePromptTokens,
  getOpeningStatus,
  type AiPlaygroundRequest,
  type AiPlaygroundResponse,
  type AiProviderId,
  type AiRecommendationRequest,
  type AiRecommendationResponse,
  type AiSettings,
  type Establishment,
  type HomeFeedPayload,
} from '@rango/shared';
import { CatalogService } from '../catalog/catalog.service.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import { ModelFactoryService } from './model-factory.service.js';

@Injectable()
export class AiService {
  private readonly dailyUsage = new Map<string, number>();

  constructor(
    private readonly supabase: SupabaseService,
    private readonly catalog: CatalogService,
    private readonly modelFactory: ModelFactoryService,
  ) {}

  async getActiveSettings(): Promise<AiSettings> {
    try {
      const { data } = await this.supabase
        .getPublicClient()
        .from('ai_settings')
        .select('*')
        .eq('singleton_key', 'default')
        .maybeSingle();

      if (!data) return DEFAULT_AI_SETTINGS;
      return {
        id: data.id,
        provider: (data.provider as AiProviderId) || 'google',
        model: data.model || 'gemini-3.5-flash-lite',
        fallback_provider:
          (data.fallback_provider as AiProviderId | null) ??
          DEFAULT_AI_SETTINGS.fallback_provider,
        fallback_model:
          data.fallback_model ?? DEFAULT_AI_SETTINGS.fallback_model,
        daily_user_limit: Number(
          data.daily_user_limit ?? DEFAULT_AI_SETTINGS.daily_user_limit ?? 20,
        ),
        temperature: Number(data.temperature ?? 0.5),
        max_tokens: Number(data.max_tokens ?? 450),
        system_prompt: data.system_prompt || DEFAULT_AI_SETTINGS.system_prompt,
        is_enabled: Boolean(data.is_enabled ?? true),
        updated_at: data.updated_at,
      };
    } catch {
      return DEFAULT_AI_SETTINGS;
    }
  }

  checkAndConsumeDailyQuota(
    userKey: string,
    limit: number,
  ): { allowed: boolean; remaining: number } {
    const cleanKey = (userKey || 'anon').slice(0, 128);
    const dayPrefix = new Date().toISOString().slice(0, 10);
    const mapKey = `${dayPrefix}:${cleanKey}`;
    const used = this.dailyUsage.get(mapKey) ?? 0;

    if (used >= limit) {
      return { allowed: false, remaining: 0 };
    }

    const nextUsed = used + 1;
    this.dailyUsage.set(mapKey, nextUsed);
    return { allowed: true, remaining: Math.max(0, limit - nextUsed) };
  }

  private async logUsage(
    userKey: string,
    provider: AiProviderId,
    model: string,
    estimatedTokens: number,
    mode: string,
  ): Promise<void> {
    try {
      await this.supabase.getPublicClient().from('ai_usage_logs').insert({
        user_key: (userKey || 'anon').slice(0, 128),
        provider,
        model,
        estimated_tokens: Math.max(0, Math.min(10000, Math.round(estimatedTokens))),
        mode,
      });
    } catch {
      // non-blocking analytics
    }
  }

  private buildCatalogTools(
    feed: HomeFeedPayload,
    payload: AiRecommendationRequest,
    collectedSlugs: Set<string>,
    toolsCalled: Set<string>,
  ) {
    return {
      searchNearbyEstablishments: tool({
        description:
          'Busca estabelecimentos reais no Rango por termo, bairro, faixa de preço (1..4) ou aberto agora.',
        parameters: jsonSchema<{
          query?: string;
          neighborhood?: string;
          openNow?: boolean;
          maxPriceTier?: number;
        }>({
          type: 'object',
          properties: {
            query: { type: 'string' },
            neighborhood: { type: 'string' },
            openNow: { type: 'boolean' },
            maxPriceTier: { type: 'number' },
          },
        }),
        execute: async ({ query, neighborhood, openNow, maxPriceTier }) => {
          toolsCalled.add('searchNearbyEstablishments');
          const matches = this.rankCandidates(
            feed.allEstablishments.filter((est) => {
              if (openNow && !getOpeningStatus(est.opening_hours).isOpen) {
                return false;
              }
              if (maxPriceTier && est.price_tier > maxPriceTier) {
                return false;
              }
              if (
                neighborhood &&
                !est.neighborhood.toLowerCase().includes(neighborhood.toLowerCase())
              ) {
                return false;
              }
              return true;
            }),
            query || payload.message,
            payload.tasteTags || [],
            neighborhood || payload.neighborhood,
            payload.lat,
            payload.lng,
          ).slice(0, 4);

          matches.forEach((m) => collectedSlugs.add(m.slug));
          return matches.map((m) => ({
            name: m.name,
            slug: m.slug,
            type: m.establishment_type,
            neighborhood: m.neighborhood,
            priceTier: m.price_tier,
            avgRating: m.avg_rating,
            status: getOpeningStatus(m.opening_hours).label,
            description: m.short_description,
          }));
        },
      }),

      findMenuItems: tool({
        description:
          'Procura pratos, porções, lanches e bebidas recomendados no cardápio dos estabelecimentos locais.',
        parameters: jsonSchema<{ query?: string; maxPrice?: number }>({
          type: 'object',
          properties: {
            query: { type: 'string' },
            maxPrice: { type: 'number' },
          },
        }),
        execute: async ({ query, maxPrice }) => {
          toolsCalled.add('findMenuItems');
          const q = (query || payload.message || '').toLowerCase();
          const items = feed.recommendedProducts
            .filter((item) => {
              const effPrice = Number(item.promo_price ?? item.price);
              if (maxPrice && effPrice > maxPrice) return false;
              if (!q) return true;
              const hay = `${item.name} ${item.description || ''} ${item.establishment_name || ''}`.toLowerCase();
              return q
                .split(/\s+/)
                .filter((w) => w.length > 2)
                .some((w) => hay.includes(w));
            })
            .slice(0, 5);

          const fallbackItems = items.length ? items : feed.recommendedProducts.slice(0, 4);
          for (const item of fallbackItems) {
            if (item.establishment_slug) collectedSlugs.add(item.establishment_slug);
          }
          return fallbackItems.map((item) => ({
            item: item.name,
            price: Number(item.promo_price ?? item.price),
            establishment: item.establishment_name,
            slug: item.establishment_slug,
            description: item.description,
          }));
        },
      }),

      getTodayEvents: tool({
        description:
          'Lista eventos, rodadas de música ao vivo, feirinhas e rolês cadastrados no bairro.',
        parameters: jsonSchema<Record<string, never>>({
          type: 'object',
          properties: {},
        }),
        execute: async () => {
          toolsCalled.add('getTodayEvents');
          const events = feed.events.slice(0, 4);
          for (const ev of events) {
            if (ev.establishment_slug) collectedSlugs.add(ev.establishment_slug);
          }
          return events.map((ev) => ({
            title: ev.title,
            date: ev.event_date,
            price: ev.price_label,
            establishment: ev.establishment_name,
            slug: ev.establishment_slug,
          }));
        },
      }),
    };
  }

  async recommend(
    payload: AiRecommendationRequest,
    overrideSettings?: AiSettings,
  ): Promise<AiRecommendationResponse> {
    const settings = overrideSettings ?? (await this.getActiveSettings());
    const userKey = payload.userKey || 'guest';
    const dailyLimit = settings.daily_user_limit ?? 20;

    const feed = await this.catalog.getHomeFeed();
    const candidates = this.rankCandidates(
      feed.allEstablishments,
      payload.message,
      payload.tasteTags || [],
      payload.neighborhood,
      payload.lat,
      payload.lng,
    );
    const topMatches = candidates.slice(0, 3);
    const defaultSlugs = topMatches.map((e) => e.slug);

    if (!overrideSettings) {
      const quota = this.checkAndConsumeDailyQuota(userKey, dailyLimit);
      if (!quota.allowed) {
        return {
          reply: `Você atingiu o limite diário de ${dailyLimit} consultas à Rango IA para manter o serviço gratuito. Enquanto isso, veja esses destaques abertos perto de você:`,
          recommendedSlugs: defaultSlugs,
          mode: 'smart-fallback',
          provider: settings.provider,
          model: settings.model,
          dailyRemaining: 0,
          estimatedTokens: 0,
        };
      }
    }

    const modelChain = settings.is_enabled
      ? this.modelFactory.resolveModelChain(settings)
      : [];

    if (modelChain.length === 0) {
      const reply = this.buildFallbackReply(payload.message, topMatches);
      return {
        reply,
        recommendedSlugs: defaultSlugs,
        mode: 'smart-fallback',
        provider: settings.provider,
        model: settings.model,
        toolsCalled: ['searchNearbyEstablishments'],
        estimatedTokens: estimatePromptTokens(payload.message + reply),
      };
    }

    const collectedSlugs = new Set<string>();
    const toolsCalled = new Set<string>();
    const tools = this.buildCatalogTools(feed, payload, collectedSlugs, toolsCalled);
    const promptText = this.buildUserPrompt(candidates, payload);
    let groundedPrompt: string | null = null;

    for (const entry of modelChain) {
      try {
        const usePreGrounded = entry.provider === 'google';
        if (usePreGrounded && !groundedPrompt) {
          groundedPrompt = this.gatherGroundedToolContext(
            feed,
            payload,
            candidates,
            collectedSlugs,
            toolsCalled,
          );
        }

        const result = await generateText({
          model: entry.model,
          system: settings.system_prompt,
          temperature: settings.temperature,
          maxTokens: settings.max_tokens,
          ...(usePreGrounded ? {} : { maxSteps: 3, tools }),
          prompt: usePreGrounded && groundedPrompt ? groundedPrompt : promptText,
        });

        const finalSlugs =
          collectedSlugs.size > 0
            ? Array.from(collectedSlugs).slice(0, 3)
            : defaultSlugs;
        const reply =
          result.text.trim() || this.buildFallbackReply(payload.message, topMatches);
        const estimatedTokens =
          result.usage?.totalTokens ??
          estimatePromptTokens(`${settings.system_prompt}\n${promptText}\n${reply}`);

        void this.logUsage(
          userKey,
          entry.provider,
          entry.modelId,
          estimatedTokens,
          entry.isFallback ? 'ai-fallback' : 'ai',
        );

        return {
          reply,
          recommendedSlugs: finalSlugs,
          mode: 'ai',
          provider: entry.provider,
          model: entry.modelId,
          usedFallback: entry.isFallback,
          toolsCalled: Array.from(toolsCalled),
          estimatedTokens,
        };
      } catch (err) {
        console.error(
          '[RangoAI] provider error:',
          entry.provider,
          entry.modelId,
          (err as Error)?.message || err,
        );
      }
    }

    const fallbackReply = this.buildFallbackReply(payload.message, topMatches);
    return {
      reply: fallbackReply,
      recommendedSlugs: defaultSlugs,
      mode: 'smart-fallback',
      provider: settings.provider,
      model: settings.model,
      usedFallback: true,
      toolsCalled: ['searchNearbyEstablishments'],
      estimatedTokens: estimatePromptTokens(fallbackReply),
    };
  }

  async recommendStream(
    payload: AiRecommendationRequest,
    res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const settings = await this.getActiveSettings();
    const userKey = payload.userKey || 'guest';
    const dailyLimit = settings.daily_user_limit ?? 20;
    const quota = this.checkAndConsumeDailyQuota(userKey, dailyLimit);

    const feed = await this.catalog.getHomeFeed();
    const candidates = this.rankCandidates(
      feed.allEstablishments,
      payload.message,
      payload.tasteTags || [],
      payload.neighborhood,
      payload.lat,
      payload.lng,
    );
    const topMatches = candidates.slice(0, 3);
    const defaultSlugs = topMatches.map((e) => e.slug);

    if (!quota.allowed) {
      const capText = `Você atingiu o limite diário de ${dailyLimit} consultas à Rango IA. Veja essas opções reais perto de você:`;
      sendEvent('token', { delta: capText });
      sendEvent('done', {
        reply: capText,
        recommendedSlugs: defaultSlugs,
        mode: 'smart-fallback',
        provider: settings.provider,
        model: settings.model,
        dailyRemaining: 0,
        estimatedTokens: 0,
      } satisfies AiRecommendationResponse);
      res.end();
      return;
    }

    const modelChain = settings.is_enabled
      ? this.modelFactory.resolveModelChain(settings)
      : [];

    const collectedSlugs = new Set<string>();
    const toolsCalled = new Set<string>();
    const tools = this.buildCatalogTools(feed, payload, collectedSlugs, toolsCalled);
    const promptText = this.buildUserPrompt(candidates, payload);
    let groundedPrompt: string | null = null;

    for (const entry of modelChain) {
      let accumulated = '';
      try {
        const usePreGrounded = entry.provider === 'google';
        if (usePreGrounded && !groundedPrompt) {
          groundedPrompt = this.gatherGroundedToolContext(
            feed,
            payload,
            candidates,
            collectedSlugs,
            toolsCalled,
          );
        }

        const result = streamText({
          model: entry.model,
          system: settings.system_prompt,
          temperature: settings.temperature,
          maxTokens: settings.max_tokens,
          ...(usePreGrounded ? {} : { maxSteps: 3, tools }),
          prompt: usePreGrounded && groundedPrompt ? groundedPrompt : promptText,
        });

        for await (const delta of result.textStream) {
          accumulated += delta;
          sendEvent('token', { delta });
        }

        const finalSlugs =
          collectedSlugs.size > 0
            ? Array.from(collectedSlugs).slice(0, 3)
            : defaultSlugs;
        const reply =
          accumulated.trim() || this.buildFallbackReply(payload.message, topMatches);
        if (!accumulated.trim()) {
          sendEvent('token', { delta: reply });
        }

        const estimatedTokens = estimatePromptTokens(
          `${settings.system_prompt}\n${promptText}\n${reply}`,
        );
        void this.logUsage(
          userKey,
          entry.provider,
          entry.modelId,
          estimatedTokens,
          entry.isFallback ? 'ai-stream-fallback' : 'ai-stream',
        );

        sendEvent('done', {
          reply,
          recommendedSlugs: finalSlugs,
          mode: 'ai',
          provider: entry.provider,
          model: entry.modelId,
          usedFallback: entry.isFallback,
          toolsCalled: Array.from(toolsCalled),
          estimatedTokens,
          dailyRemaining: quota.remaining,
        } satisfies AiRecommendationResponse);
        res.end();
        return;
      } catch (err) {
        console.error(
          '[RangoAI] stream provider error:',
          entry.provider,
          entry.modelId,
          (err as Error)?.message || err,
        );
        if (accumulated.length > 0) {
          break;
        }
      }
    }

    const fallbackReply = this.buildFallbackReply(payload.message, topMatches);
    for (const chunk of fallbackReply.match(/.{1,18}/g) || [fallbackReply]) {
      sendEvent('token', { delta: chunk });
    }
    sendEvent('done', {
      reply: fallbackReply,
      recommendedSlugs: defaultSlugs,
      mode: 'smart-fallback',
      provider: settings.provider,
      model: settings.model,
      usedFallback: modelChain.length > 0,
      toolsCalled: ['searchNearbyEstablishments'],
      estimatedTokens: estimatePromptTokens(fallbackReply),
      dailyRemaining: quota.remaining,
    } satisfies AiRecommendationResponse);
    res.end();
  }

  async runPlayground(payload: AiPlaygroundRequest): Promise<AiPlaygroundResponse> {
    const started = Date.now();
    const active = await this.getActiveSettings();
    const override: AiSettings = {
      ...active,
      provider: payload.provider || active.provider,
      model: payload.model || active.model,
      fallback_provider:
        payload.fallback_provider !== undefined
          ? payload.fallback_provider
          : active.fallback_provider,
      fallback_model:
        payload.fallback_model !== undefined
          ? payload.fallback_model
          : active.fallback_model,
      temperature: Number(payload.temperature ?? active.temperature),
      max_tokens: Number(payload.max_tokens ?? active.max_tokens),
      system_prompt: payload.system_prompt || active.system_prompt,
      is_enabled: true,
    };

    const result = await this.recommend(
      {
        message: payload.message || 'Quero um boteco barato e aberto agora',
        neighborhood: payload.neighborhood,
        tasteTags: payload.tasteTags,
        userKey: 'bko-playground',
      },
      override,
    );

    return {
      ...result,
      durationMs: Date.now() - started,
    };
  }

  private gatherGroundedToolContext(
    feed: HomeFeedPayload,
    payload: AiRecommendationRequest,
    candidates: Establishment[],
    collectedSlugs: Set<string>,
    toolsCalled: Set<string>,
  ): string {
    const topPlaces = candidates.slice(0, 4);
    toolsCalled.add('searchNearbyEstablishments');
    topPlaces.forEach((m) => collectedSlugs.add(m.slug));

    const q = (payload.message || '').toLowerCase();
    const tokens = q.split(/\s+/).filter((w) => w.length > 2);
    const matchedItems = feed.recommendedProducts
      .filter((item) => {
        const hay = `${item.name} ${item.description || ''} ${item.establishment_name || ''}`.toLowerCase();
        return tokens.some((w) => hay.includes(w));
      })
      .slice(0, 4);
    const itemsToShow = matchedItems.length
      ? matchedItems
      : feed.recommendedProducts.slice(0, 3);
    if (itemsToShow.length > 0) {
      toolsCalled.add('findMenuItems');
      itemsToShow.forEach((it) => {
        if (it.establishment_slug) collectedSlugs.add(it.establishment_slug);
      });
    }

    const events = feed.events.slice(0, 3);
    if (events.length > 0) {
      toolsCalled.add('getTodayEvents');
    }

    const placeLines = topPlaces
      .map(
        (e) =>
          `- ${e.name} (bairro: ${e.neighborhood}, tipo: ${e.establishment_type}, nota: ${e.avg_rating}, ${getOpeningStatus(e.opening_hours).label}): ${e.short_description}`,
      )
      .join('\n');

    const itemLines = itemsToShow
      .map(
        (it) =>
          `- ${it.name} (R$ ${Number(it.promo_price ?? it.price).toFixed(2)}) em ${it.establishment_name || 'parceiro'}`,
      )
      .join('\n');

    const eventLines = events
      .map((ev) => `- ${ev.title} (${ev.price_label}) em ${ev.establishment_name || 'bairro'}`)
      .join('\n');

    return `Perfil do usuário: gostos=[${(payload.tasteTags || []).join(', ') || 'variado'}], bairro="${payload.neighborhood || 'não informado'}".\nPedido: "${payload.message}"\n\nLocais reais encontrados:\n${placeLines}\n\nSugestões do cardápio:\n${itemLines || '- Nenhuma'}\n\nEventos do bairro:\n${eventLines || '- Nenhum'}\n\nResponda indicando os 2 ou 3 melhores locais acima pelo nome, explicando por que combinam e lembrando do botão do WhatsApp.`;
  }

  private buildUserPrompt(
    candidates: Establishment[],
    payload: AiRecommendationRequest,
  ): string {
    const catalogContext = candidates
      .slice(0, 6)
      .map(
        (e) =>
          `- ${e.name} (slug: ${e.slug}, tipo: ${e.establishment_type}, bairro: ${e.neighborhood}, nota: ${e.avg_rating}, ${getOpeningStatus(e.opening_hours).label}): ${e.short_description}`,
      )
      .join('\n');

    return `Perfil do usuário: gostos=[${(payload.tasteTags || []).join(', ') || 'variado'}], bairro="${payload.neighborhood || 'não informado'}".\nPedido: "${payload.message}"\nUse suas tools para checar estabelecimentos abertos, pratos do cardápio ou eventos de hoje quando fizer sentido.\n\nLocais em destaque no catálogo:\n${catalogContext}\n\nResponda indicando os melhores 2 ou 3 locais pelo nome, explicando por que combinam e lembrando do botão do WhatsApp.`;
  }

  private rankCandidates(
    establishments: Establishment[],
    message: string,
    tasteTags: string[],
    neighborhood?: string,
    lat?: number,
    lng?: number,
  ): Establishment[] {
    const tokens = `${message} ${tasteTags.join(' ')} ${neighborhood || ''}`
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    return [...establishments].sort((a, b) => {
      const score = (e: Establishment) => {
        const hay =
          `${e.name} ${e.establishment_type} ${e.short_description} ${e.neighborhood} ${e.category_name || ''}`.toLowerCase();
        let pts = Number(e.avg_rating || 4.5);
        if (e.is_daily_pick) pts += 1.5;
        if (getOpeningStatus(e.opening_hours).isOpen) pts += 0.9;
        if (typeof lat === 'number' && typeof lng === 'number') {
          const dist = calculateDistanceKm(lat, lng, e.latitude, e.longitude);
          pts += Math.max(0, 2.5 - dist * 0.25);
        }
        for (const t of tokens) {
          if (hay.includes(t)) pts += 2.2;
        }
        return pts;
      };
      return score(b) - score(a);
    });
  }

  private buildFallbackReply(query: string, matches: Establishment[]): string {
    if (!matches.length) {
      return 'Não encontrei locais ativos no momento, mas explore as categorias na Home para ver os destaques do bairro!';
    }
    const list = matches
      .map(
        (e, i) =>
          `${i + 1}. **${e.name}** (${e.neighborhood}) — ${e.short_description}`,
      )
      .join('\n');
    return `Separei essas opções perfeitas para "${query || 'seu momento'}":\n${list}\n\nToque em qualquer card abaixo para ver o mapa, horário e chamar direto no WhatsApp!`;
  }
}
