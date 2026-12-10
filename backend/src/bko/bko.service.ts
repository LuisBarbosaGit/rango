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
    const [est, cat, rev, ban, ads, ai, rep] = await Promise.all([
      db.from('establishments').select('id, whatsapp_clicks'),
      db.from('categories').select('id'),
      db.from('reviews').select('id'),
      db.from('banners').select('id'),
      db.from('ad_placements').select('id'),
      db.from('ai_settings').select('provider, model, is_enabled').eq('singleton_key', 'default').maybeSingle(),
      db.from('establishment_reports').select('id').eq('status', 'open'),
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
      openReportsCount: rep.data?.length || 0,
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

  async moderateReview(
    token: string,
    reviewId: string,
    payload: {
      is_approved?: boolean;
      admin_reply?: string | null;
      admin_reply_author?: string | null;
    },
  ) {
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof payload.is_approved === 'boolean') {
      updates.is_approved = payload.is_approved;
    }
    if (payload.admin_reply !== undefined) {
      const cleanReply = payload.admin_reply?.trim() || null;
      updates.admin_reply = cleanReply;
      updates.admin_reply_author = cleanReply ? payload.admin_reply_author?.trim() || 'Equipe Rango' : null;
      updates.admin_replied_at = cleanReply ? new Date().toISOString() : null;
    }

    const { data, error } = await this.client(token)
      .from('reviews')
      .update(updates)
      .eq('id', reviewId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async listCommunityMessages(token: string, limit = 80) {
    const { data, error } = await this.client(token)
      .from('community_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  }

  async moderateCommunityMessage(token: string, messageId: string, isHidden: boolean) {
    const { data, error } = await this.client(token)
      .from('community_messages')
      .update({ is_hidden: isHidden })
      .eq('id', messageId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async deleteCommunityMessage(token: string, messageId: string) {
    const { error } = await this.client(token)
      .from('community_messages')
      .delete()
      .eq('id', messageId);
    if (error) throw error;
    return { deleted: true, id: messageId };
  }

  async listReports(token: string) {
    const { data, error } = await this.client(token)
      .from('establishment_reports')
      .select('*, establishments(name)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return data || [];
  }

  async updateReportStatus(
    token: string,
    reportId: string,
    status: 'open' | 'resolved' | 'dismissed',
    adminNote?: string | null,
  ) {
    if (status !== 'open' && status !== 'resolved' && status !== 'dismissed') {
      throw new BadRequestException('Status inválido. Use "open", "resolved" ou "dismissed".');
    }

    const { data, error } = await this.client(token)
      .from('establishment_reports')
      .update({
        status,
        admin_note: adminNote?.trim() || null,
        resolved_at: status === 'open' ? null : new Date().toISOString(),
      })
      .eq('id', reportId)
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
