import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { ModelFactoryService } from './model-factory.service.js';

@Module({
  imports: [CatalogModule],
  controllers: [AiController],
  providers: [AiService, ModelFactoryService],
  exports: [AiService, ModelFactoryService],
})
export class AiModule {}
