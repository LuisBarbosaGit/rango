import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CatalogService } from './catalog.service.js';

@Controller('api')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('home')
  getHome() {
    return this.catalog.getHomeFeed();
  }

  @Get('establishments')
  listEstablishments(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('dailyPick') dailyPick?: string,
  ) {
    return this.catalog.listEstablishments({
      q,
      category,
      dailyPick: dailyPick === 'true',
    });
  }

  @Get('establishments/nearby')
  getNearby(
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('category') category?: string,
  ) {
    const parsedLat = lat ? Number(lat) : -23.5614;
    const parsedLng = lng ? Number(lng) : -46.6559;
    const parsedRadius = radiusKm ? Number(radiusKm) : 15;
    return this.catalog.getNearby(parsedLat, parsedLng, parsedRadius, category);
  }

  @Get('establishments/:slug')
  getDetail(@Param('slug') slug: string) {
    return this.catalog.getEstablishmentDetail(slug);
  }

  @Post('establishments/:id/whatsapp-click')
  @Throttle({ default: { limit: 25, ttl: 60_000 } })
  trackClick(
    @Param('id') id: string,
    @Body() body?: { surface?: string },
  ) {
    return this.catalog.trackWhatsAppClick(id, body?.surface || 'web');
  }
}
