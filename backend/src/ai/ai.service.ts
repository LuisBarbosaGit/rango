import { Injectable } from '@nestjs/common';
import { generateText } from 'ai';
import {
  DEFAULT_AI_SETTINGS,
  type AiProviderId,
  type AiRecommendationRequest,
  type AiRecommendationResponse,
  type AiSettings,
  type Establishment,
} from '@rango/shared';
import { CatalogService } from '../catalog/catalog.service.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import { ModelFactoryService } from './model-factory.service.js';

@Injectable()
export class AiService {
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
        model: data.model || 'gemini-2.5-flash-lite',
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

  async recommend(payload: AiRecommendationRequest): Promise<AiRecommendationResponse> {
    const settings = await this.getActiveSettings();
    const feed = await this.catalog.getHomeFeed();
    const candidates = this.rankCandidates(
      feed.allEstablishments,
      payload.message,
      payload.tasteTags || [],
      payload.neighborhood,
    );
    const topMatches = candidates.slice(0, 3);
    const recommendedSlugs = topMatches.map((e) => e.slug);

    if (!settings.is_enabled) {
      return {
        reply: this.buildFallbackReply(payload.message, topMatches),
        recommendedSlugs,
        mode: 'smart-fallback',
        provider: settings.provider,
        model: settings.model,
      };
    }

    const model = this.modelFactory.createModel(settings.provider, settings.model);
    if (!model) {
      return {
        reply: this.buildFallbackReply(payload.message, topMatches),
        recommendedSlugs,
        mode: 'smart-fallback',
        provider: settings.provider,
        model: settings.model,
      };
    }

    try {
      const catalogContext = candidates
        .slice(0, 6)
        .map(
          (e) =>
            `- ${e.name} (slug: ${e.slug}, tipo: ${e.establishment_type}, bairro: ${e.neighborhood}, nota: ${e.avg_rating}): ${e.short_description}`,
        )
        .join('\n');

      const result = await generateText({
        model,
        system: settings.system_prompt,
        temperature: settings.temperature,
        maxTokens: settings.max_tokens,
        prompt: `Perfil do usuário: gostos=[${(payload.tasteTags || []).join(', ') || 'variado'}], bairro="${payload.neighborhood || 'não informado'}".\nPedido: "${payload.message}"\n\nLocais reais no Rango:\n${catalogContext}\n\nResponda indicando os melhores 2 ou 3 locais pelo nome e explicando por que combinam.`,
      });

      return {
        reply: result.text.trim() || this.buildFallbackReply(payload.message, topMatches),
        recommendedSlugs,
        mode: 'ai',
        provider: settings.provider,
        model: settings.model,
      };
    } catch {
      return {
        reply: this.buildFallbackReply(payload.message, topMatches),
        recommendedSlugs,
        mode: 'smart-fallback',
        provider: settings.provider,
        model: settings.model,
      };
    }
  }

  private rankCandidates(
    establishments: Establishment[],
    message: string,
    tasteTags: string[],
    neighborhood?: string,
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
