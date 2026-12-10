import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { AiSettings } from '@rango/shared';
import { AdminGuard } from './admin.guard.js';
import { AuditLogInterceptor } from './audit-log.interceptor.js';
import { BkoService } from './bko.service.js';

@Controller('api/bko')
@UseGuards(AdminGuard)
@UseInterceptors(AuditLogInterceptor)
export class BkoController {
  constructor(private readonly bko: BkoService) {}

  @Get('overview')
  getOverview(@Req() req: any) {
    return this.bko.getOverview(req.adminToken);
  }

  @Post('establishments')
  saveEstablishment(@Req() req: any, @Body() body: Record<string, unknown>) {
    return this.bko.upsertEstablishment(req.adminToken, body);
  }

  @Post('categories')
  saveCategory(@Req() req: any, @Body() body: Record<string, unknown>) {
    return this.bko.upsertCategory(req.adminToken, body);
  }

  @Post('banners')
  saveBanner(@Req() req: any, @Body() body: Record<string, unknown>) {
    return this.bko.upsertBanner(req.adminToken, body);
  }

  @Post('ads')
  saveAd(@Req() req: any, @Body() body: Record<string, unknown>) {
    return this.bko.upsertAdPlacement(req.adminToken, body);
  }

  @Patch('reviews/:id')
  moderateReview(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { is_approved: boolean },
  ) {
    return this.bko.moderateReview(req.adminToken, id, Boolean(body.is_approved));
  }

  @Get('ai-settings')
  getAiSettings(@Req() req: any) {
    return this.bko.getAiSettings(req.adminToken);
  }

  @Patch('ai-settings')
  updateAiSettings(@Req() req: any, @Body() body: Partial<AiSettings>) {
    return this.bko.updateAiSettings(req.adminToken, body);
  }

  @Get('audit-logs')
  listAuditLogs(@Req() req: any) {
    return this.bko.listAuditLogs(req.adminToken);
  }

  @Get('users')
  listUsers(@Req() req: any) {
    return this.bko.listUsers(req.adminToken);
  }

  @Patch('users/:id/role')
  setUserRole(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { role: 'user' | 'admin' },
  ) {
    return this.bko.setUserRole(req.adminToken, id, body?.role, req.adminUserId);
  }
}
