import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { AdminGuard } from './admin.guard.js';
import { AuditLogInterceptor } from './audit-log.interceptor.js';
import { BkoController } from './bko.controller.js';
import { BkoService } from './bko.service.js';

@Module({
  imports: [AiModule],
  controllers: [BkoController],
  providers: [BkoService, AdminGuard, AuditLogInterceptor],
})
export class BkoModule {}
