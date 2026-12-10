import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get()
  root() {
    return {
      service: 'rango-api',
      status: 'ok',
      docs: '/api/health',
    };
  }

  @Get('api/health')
  health() {
    return {
      ok: true,
      service: 'rango-api',
      timestamp: new Date().toISOString(),
    };
  }
}
