import { Injectable } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private readonly url =
    process.env.SUPABASE_URL || 'https://asdtroxvtlxntiqfthbx.supabase.co';
  private readonly anonKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    'sb_publishable_4INS92HDIRIYvA9VRTxiTg_2SKCM6BX';
  private readonly serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  private readonly publicClient: SupabaseClient = createClient(this.url, this.anonKey, {
    auth: { persistSession: false },
  });

  getPublicClient(): SupabaseClient {
    return this.publicClient;
  }

  getPrivilegedClient(): SupabaseClient {
    if (this.serviceRoleKey) {
      return createClient(this.url, this.serviceRoleKey, {
        auth: { persistSession: false },
      });
    }
    return this.publicClient;
  }

  getClientForToken(token: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: { persistSession: false },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });
  }
}
