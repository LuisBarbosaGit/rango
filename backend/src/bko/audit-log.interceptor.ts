import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { SupabaseService } from '../supabase/supabase.service.js';

export function resolveAuditMeta(method: string, urlPath: string): {
  action: string;
  entityType: string;
} {
  const upper = method.toUpperCase();
  let action = 'UPDATE';
  if (urlPath.includes('/role')) action = 'ROLE_CHANGE';
  else if (urlPath.includes('/reviews') || urlPath.includes('/chat')) action = 'MODERATE';
  else if (upper === 'POST') action = 'CREATE';
  else if (upper === 'DELETE') action = 'DELETE';

  let entityType = 'unknown';
  if (urlPath.includes('/establishments')) entityType = 'establishment';
  else if (urlPath.includes('/categories')) entityType = 'category';
  else if (urlPath.includes('/banners')) entityType = 'banner';
  else if (urlPath.includes('/ads')) entityType = 'ad_placement';
  else if (urlPath.includes('/reviews')) entityType = 'review';
  else if (urlPath.includes('/chat')) entityType = 'community_message';
  else if (urlPath.includes('/reports')) entityType = 'establishment_report';
  else if (urlPath.includes('/ai-settings')) entityType = 'ai_settings';
  else if (urlPath.includes('/users')) entityType = 'profile';

  return { action, entityType };
}

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private readonly supabase: SupabaseService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const method = String(req?.method || 'GET').toUpperCase();
    const isMutation = method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE';

    if (!isMutation || !req?.adminToken || !req?.adminUserId) {
      return next.handle();
    }

    const { action, entityType } = resolveAuditMeta(method, String(req.url || ''));
    const entityId = req.params?.id ? String(req.params.id) : null;

    return next.handle().pipe(
      tap((result) => {
        const resolvedId = entityId || (result?.id ? String(result.id) : null);
        this.supabase
          .getClientForToken(req.adminToken)
          .from('admin_audit_logs')
          .insert({
            admin_user_id: req.adminUserId,
            admin_email: req.adminUserEmail || null,
            action,
            entity_type: entityType,
            entity_id: resolvedId,
            payload: req.body && typeof req.body === 'object' ? req.body : {},
          })
          .then(() => undefined, () => undefined);
      }),
    );
  }
}
