import { Body, Controller, Get, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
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
        is_enabled: active.is_enabled,
      },
      catalog: AI_MODEL_CATALOG,
    };
  }

  @Post('recommend')
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  recommend(@Body() body: AiRecommendationRequest) {
    return this.aiService.recommend({
      message: body?.message || 'Me recomende um lugar bom e barato perto de mim',
      tasteTags: Array.isArray(body?.tasteTags) ? body.tasteTags : [],
      neighborhood: body?.neighborhood,
      lat: body?.lat,
      lng: body?.lng,
    });
  }
}
