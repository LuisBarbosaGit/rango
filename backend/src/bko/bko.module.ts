import { Module } from '@nestjs/common';
import { AdminGuard } from './admin.guard.js';
import { BkoController } from './bko.controller.js';
import { BkoService } from './bko.service.js';

@Module({
  controllers: [BkoController],
  providers: [BkoService, AdminGuard],
})
export class BkoModule {}
