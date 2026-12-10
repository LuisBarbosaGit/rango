import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers?.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de autenticação ausente.');
    }

    const token = authHeader.slice(7).trim();
    const userClient = this.supabase.getClientForToken(token);
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);

    if (userErr || !userData?.user) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    const { data: profile } = await userClient
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profile?.role !== 'admin') {
      throw new ForbiddenException('Acesso restrito a administradores do BKO.');
    }

    request.adminToken = token;
    request.adminUserId = userData.user.id;
    request.adminUserEmail = userData.user.email || null;
    return true;
  }
}
