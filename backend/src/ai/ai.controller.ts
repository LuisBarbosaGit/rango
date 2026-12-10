import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AI_MODEL_CATALOG, type AiRecommendationRequest } from '@rango/shared';
import { AiService } from './ai.service.js';

@Controller('api/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('models')
  async getPublicModelInfo() {
    const active = await this.aiService.getActiveSettings();
    return {
      active: {
        provider: active.provider,
        model: active.model,
        fallback_provider: active.fallback_provider ?? null,
        fallback_model: active.fallback_model ?? null,
        daily_user_limit: active.daily_user_limit ?? 20,
        is_enabled: active.is_enabled,
      },
      catalog: AI_MODEL_CATALOG,
    };
  }

  private normalizeRequest(body: AiRecommendationRequest): AiRecommendationRequest {
    return {
      message: body?.message || 'Me recomende um lugar bom e barato perto de mim',
      tasteTags: Array.isArray(body?.tasteTags) ? body.tasteTags : [],
      neighborhood: body?.neighborhood,
      lat: body?.lat,
      lng: body?.lng,
      userKey: body?.userKey,
      stream: body?.stream,
    };
  }

  @Post('recommend')
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  async recommend(
    @Body() body: AiRecommendationRequest,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const normalized = this.normalizeRequest(body);
    const wantsStream =
      normalized.stream === true ||
      String(req.headers.accept || '').includes('text/event-stream');

    if (wantsStream) {
      await this.aiService.recommendStream(normalized, res);
      return;
    }

    const result = await this.aiService.recommend(normalized);
    res.json(result);
  }

  @Post('recommend/stream')
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  async recommendStream(
    @Body() body: AiRecommendationRequest,
    @Res() res: Response,
  ) {
    await this.aiService.recommendStream(this.normalizeRequest(body), res);
  }
}
