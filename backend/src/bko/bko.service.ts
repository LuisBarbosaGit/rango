import { BadRequestException, Injectable } from '@nestjs/common';
import type { AiSettings } from '@rango/shared';
import { SupabaseService } from '../supabase/supabase.service.js';

@Injectable()
export class BkoService {
  constructor(private readonly supabase: SupabaseService) {}

  private client(token: string) {
    return this.supabase.getClientForToken(token);
  }

  async getOverview(token: string) {
    const db = this.client(token);
    const [est, cat, rev, ban, ads, ai] = await Promise.all([
      db.from('establishments').select('id, whatsapp_clicks'),
      db.from('categories').select('id'),
      db.from('reviews').select('id'),
      db.from('banners').select('id'),
      db.from('ad_placements').select('id'),
      db.from('ai_settings').select('provider, model, is_enabled').eq('singleton_key', 'default').maybeSingle(),
    ]);

    const totalClicks = (est.data || []).reduce(
      (sum: number, row: any) => sum + Number(row.whatsapp_clicks || 0),
      0,
    );

    return {
      establishmentsCount: est.data?.length || 0,
      categoriesCount: cat.data?.length || 0,
      reviewsCount: rev.data?.length || 0,
      bannersCount: ban.data?.length || 0,
      adsCount: ads.data?.length || 0,
      totalWhatsAppClicks: totalClicks,
      aiConfig: ai.data || { provider: 'google', model: 'gemini-2.5-flash-lite', is_enabled: true },
    };
  }

  async upsertEstablishment(token: string, payload: Record<string, unknown>) {
    const { data, error } = await this.client(token)
      .from('establishments')
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async upsertCategory(token: string, payload: Record<string, unknown>) {
    const { data, error } = await this.client(token)
      .from('categories')
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async upsertBanner(token: string, payload: Record<string, unknown>) {
    const { data, error } = await this.client(token)
      .from('banners')
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async upsertAdPlacement(token: string, payload: Record<string, unknown>) {
    const { data, error } = await this.client(token)
      .from('ad_placements')
      .upsert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async moderateReview(token: string, reviewId: string, isApproved: boolean) {
    const { data, error } = await this.client(token)
      .from('reviews')
      .update({ is_approved: isApproved, updated_at: new Date().toISOString() })
      .eq('id', reviewId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async getAiSettings(token: string) {
    const { data, error } = await this.client(token)
      .from('ai_settings')
      .select('*')
      .eq('singleton_key', 'default')
      .single();
    if (error) throw error;
    return data;
  }

  async updateAiSettings(token: string, payload: Partial<AiSettings>) {
    const { data, error } = await this.client(token)
      .from('ai_settings')
      .update({
        ...payload,
        updated_at: new Date().toISOString(),
      })
      .eq('singleton_key', 'default')
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async listAuditLogs(token: string, limit = 50) {
    const { data, error } = await this.client(token)
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  }

  async listUsers(token: string) {
    const { data, error } = await this.client(token)
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async setUserRole(
    token: string,
    targetUserId: string,
    role: 'user' | 'admin',
    actingAdminId?: string,
  ) {
    if (role !== 'user' && role !== 'admin') {
      throw new BadRequestException('Papel inválido. Use "user" ou "admin".');
    }
    if (actingAdminId && actingAdminId === targetUserId && role !== 'admin') {
      throw new BadRequestException('Um administrador não pode remover o próprio acesso.');
    }

    const { data, error } = await this.client(token)
      .from('profiles')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', targetUserId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}
