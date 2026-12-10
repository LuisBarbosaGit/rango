import { Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module.js';
import { BkoModule } from './bko/bko.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { HealthController } from './health.controller.js';
import { SupabaseModule } from './supabase/supabase.module.js';

@Module({
  imports: [SupabaseModule, CatalogModule, AiModule, BkoModule],
  controllers: [HealthController],
})
export class AppModule {}
