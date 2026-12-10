import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { resolveAuditMeta } from '../bko/audit-log.interceptor.js';
import { BkoService } from '../bko/bko.service.js';

describe('BKO Security & Audit Helpers', () => {
  it('blocks self-demotion and invalid role assignments', async () => {
    const fakeSupabase = {
      getClientForToken: () => {
        throw new Error('Should not reach DB on invalid request');
      },
    } as any;

    const service = new BkoService(fakeSupabase);

    await expect(
      service.setUserRole('token', 'admin-1', 'user', 'admin-1'),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.setUserRole('token', 'user-2', 'superadmin' as any, 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('maps BKO mutation routes to structured audit actions and entities', () => {
    expect(resolveAuditMeta('POST', '/api/bko/establishments')).toEqual({
      action: 'CREATE',
      entityType: 'establishment',
    });
    expect(resolveAuditMeta('PATCH', '/api/bko/users/123/role')).toEqual({
      action: 'ROLE_CHANGE',
      entityType: 'profile',
    });
    expect(resolveAuditMeta('PATCH', '/api/bko/reviews/abc')).toEqual({
      action: 'MODERATE',
      entityType: 'review',
    });
  });
});
